import { and, eq, isNull, sql } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../../database";
import { projectPageTable } from "../../database/schema";
import { pageAncestorIds } from "../page-tree";
import { canSeePage } from "../page-visibility";
import { publishPageUpdate } from "../publish-page-event";
import { PAGE_MAX_DEPTH } from "../schema";

type CreatePageInput = {
  projectId: string;
  userId: string;
  canManageProject: boolean;
  title?: string;
  icon?: string | null;
  content?: string;
  parentId?: string | null;
  visibility?: "project" | "private";
};

async function createPage(input: CreatePageInput) {
  const page = await db.transaction(async (tx) => {
    // Serialize page creates per project so siblings get distinct positions.
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(1526, hashtext(${input.projectId}))`,
    );

    let visibility = input.visibility ?? "project";
    const parentId = input.parentId ?? null;
    if (parentId) {
      const [parent] = await tx
        .select()
        .from(projectPageTable)
        .where(
          and(
            eq(projectPageTable.id, parentId),
            eq(projectPageTable.projectId, input.projectId),
          ),
        )
        .limit(1);
      if (!parent || !canSeePage(parent, input.userId, input.canManageProject))
        throw new HTTPException(404, { message: "Parent page not found" });
      if ((await pageAncestorIds(tx, parentId)).length >= PAGE_MAX_DEPTH)
        throw new HTTPException(400, {
          message: `Pages can be nested at most ${PAGE_MAX_DEPTH} levels deep`,
        });
      visibility = parent.visibility;
    }

    const [last] = await tx
      .select({
        position: sql<number>`coalesce(max(${projectPageTable.position}), -1)`,
      })
      .from(projectPageTable)
      .where(
        and(
          eq(projectPageTable.projectId, input.projectId),
          parentId
            ? eq(projectPageTable.parentId, parentId)
            : isNull(projectPageTable.parentId),
        ),
      );

    const [created] = await tx
      .insert(projectPageTable)
      .values({
        projectId: input.projectId,
        parentId,
        title: input.title ?? "",
        icon: input.icon ?? null,
        content: input.content ?? "",
        visibility,
        position: Number(last?.position ?? -1) + 1,
        createdBy: input.userId,
        updatedBy: input.userId,
      })
      .returning();
    return created;
  });

  if (!page) throw new HTTPException(500, { message: "Failed to create page" });
  if (page.visibility === "project")
    await publishPageUpdate(page.projectId, page.id);
  return page;
}

export default createPage;
