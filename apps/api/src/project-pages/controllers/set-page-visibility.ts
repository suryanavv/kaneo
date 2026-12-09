import { eq, inArray } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../../database";
import { projectPageTable } from "../../database/schema";
import { ApiError } from "../../errors/api-error";
import type { ProjectPage } from "../load-visible-page";
import { pageSubtree } from "../page-tree";
import { publishPageUpdate } from "../publish-page-event";

// Visibility belongs to a whole page tree, so it is changed on the top-level
// page and applied to every page under it.
async function setPageVisibility(
  page: ProjectPage,
  userId: string,
  visibility: "project" | "private",
) {
  if (page.parentId)
    throw new ApiError(400, {
      message: "Change visibility on the top-level page.",
      code: "PAGE_NOT_TOP_LEVEL",
    });
  if (page.createdBy !== userId)
    throw new HTTPException(403, {
      message: "Only the page's creator can change its visibility",
    });
  if (page.visibility === visibility) return page;

  const updated = await db.transaction(async (tx) => {
    const subtree = await pageSubtree(tx, page.id);
    if (
      visibility === "private" &&
      subtree.some((row) => row.createdBy !== userId)
    )
      throw new ApiError(409, {
        message:
          "Other people created pages inside this one, so it can't be made private.",
        code: "PAGE_HAS_OTHER_AUTHORS",
      });
    await tx
      .update(projectPageTable)
      .set({ visibility })
      .where(
        inArray(
          projectPageTable.id,
          subtree.map((row) => row.id),
        ),
      );
    const [row] = await tx
      .select()
      .from(projectPageTable)
      .where(eq(projectPageTable.id, page.id));
    return row;
  });

  if (!updated) throw new HTTPException(404, { message: "Page not found" });
  // Sent both ways: others add the page, or drop it from their tree.
  await publishPageUpdate(updated.projectId, updated.id);
  return updated;
}

export default setPageVisibility;
