import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import db from "../database";
import { projectPageTable } from "../database/schema";
import { hasWorkspacePermission } from "../utils/require-workspace-permission";
import { canSeePage } from "./page-visibility";

export type ProjectPage = typeof projectPageTable.$inferSelect;

/** Loads a page the caller may see; hidden private pages read as missing. */
export async function loadVisiblePage(
  c: Context,
  id: string,
): Promise<ProjectPage> {
  const userId = c.get("userId") as string;
  const [page] = await db
    .select()
    .from(projectPageTable)
    .where(eq(projectPageTable.id, id))
    .limit(1);
  if (!page) throw new HTTPException(404, { message: "Page not found" });

  const orphanedPrivate = page.visibility === "private" && !page.createdBy;
  const canManage = orphanedPrivate
    ? await hasWorkspacePermission(c, { project: ["update"] })
    : false;
  if (!canSeePage(page, userId, canManage)) {
    throw new HTTPException(404, { message: "Page not found" });
  }
  return page;
}
