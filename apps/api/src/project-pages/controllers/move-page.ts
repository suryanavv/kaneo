import { and, asc, eq, isNull, ne, sql } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../../database";
import { projectPageTable } from "../../database/schema";
import { ApiError } from "../../errors/api-error";
import type { ProjectPage } from "../load-visible-page";
import { pageAncestorIds, pageSubtree } from "../page-tree";
import { canSeePage } from "../page-visibility";
import { publishPageUpdate } from "../publish-page-event";
import { PAGE_MAX_DEPTH } from "../schema";

async function movePage(
  page: ProjectPage,
  userId: string,
  canManageProject: boolean,
  target: { parentId: string | null; position: number },
) {
  const moved = await db.transaction(async (tx) => {
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(1526, hashtext(${page.projectId}))`,
    );

    if (target.parentId) {
      const [parent] = await tx
        .select()
        .from(projectPageTable)
        .where(
          and(
            eq(projectPageTable.id, target.parentId),
            eq(projectPageTable.projectId, page.projectId),
          ),
        )
        .limit(1);
      if (!parent || !canSeePage(parent, userId, canManageProject))
        throw new HTTPException(404, { message: "Parent page not found" });
      if (parent.visibility !== page.visibility)
        throw new ApiError(400, {
          message:
            "Private and shared pages can't be nested in each other. Change the page's visibility first.",
          code: "PAGE_VISIBILITY_MISMATCH",
        });
      const ancestors = await pageAncestorIds(tx, target.parentId);
      if (ancestors.includes(page.id))
        throw new ApiError(400, {
          message: "A page can't be moved inside itself.",
          code: "PAGE_MOVE_CYCLE",
        });
      const subtreeHeight = Math.max(
        ...(await pageSubtree(tx, page.id)).map((row) => row.depth),
      );
      if (ancestors.length + 1 + subtreeHeight > PAGE_MAX_DEPTH)
        throw new HTTPException(400, {
          message: `Pages can be nested at most ${PAGE_MAX_DEPTH} levels deep`,
        });
    }

    const siblings = await tx
      .select({ id: projectPageTable.id, position: projectPageTable.position })
      .from(projectPageTable)
      .where(
        and(
          eq(projectPageTable.projectId, page.projectId),
          target.parentId
            ? eq(projectPageTable.parentId, target.parentId)
            : isNull(projectPageTable.parentId),
          ne(projectPageTable.id, page.id),
        ),
      )
      .orderBy(asc(projectPageTable.position), asc(projectPageTable.createdAt));

    const order = siblings.map((sibling) => sibling.id);
    order.splice(Math.min(target.position, order.length), 0, page.id);

    for (const [position, id] of order.entries()) {
      const current = siblings.find((sibling) => sibling.id === id);
      if (id !== page.id && current?.position === position) continue;
      await tx
        .update(projectPageTable)
        .set(
          id === page.id
            ? { position, parentId: target.parentId }
            : { position },
        )
        .where(eq(projectPageTable.id, id));
    }

    const [row] = await tx
      .select()
      .from(projectPageTable)
      .where(eq(projectPageTable.id, page.id));
    return row;
  });

  if (!moved) throw new HTTPException(404, { message: "Page not found" });
  if (moved.visibility === "project")
    await publishPageUpdate(moved.projectId, moved.id);
  return moved;
}

export default movePage;
