import { and, eq, sql } from "drizzle-orm";
import db from "../../database";
import { projectPageTable } from "../../database/schema";
import { ApiError } from "../../errors/api-error";
import { deleteOrphanedPageAssets } from "../../storage/cleanup-page-assets";
import type { ProjectPage } from "../load-visible-page";
import { publishPageUpdate } from "../publish-page-event";

type UpdatePageInput = {
  title?: string;
  icon?: string | null;
  content?: string;
  version: number;
};

async function updatePage(
  page: ProjectPage,
  userId: string,
  input: UpdatePageInput,
) {
  if (page.lockedAt) {
    throw new ApiError(409, {
      message: "This page is locked. Unlock it to edit.",
      code: "PAGE_LOCKED",
    });
  }

  const [updated] = await db
    .update(projectPageTable)
    .set({
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.icon !== undefined ? { icon: input.icon } : {}),
      ...(input.content !== undefined ? { content: input.content } : {}),
      updatedBy: userId,
      version: sql`${projectPageTable.version} + 1`,
    })
    .where(
      and(
        eq(projectPageTable.id, page.id),
        eq(projectPageTable.version, input.version),
        sql`${projectPageTable.lockedAt} is null`,
      ),
    )
    .returning();

  if (!updated) {
    throw new ApiError(409, {
      message: "This page changed since you opened it. Reload to continue.",
      code: "PAGE_VERSION_CONFLICT",
    });
  }

  if (input.content !== undefined) {
    deleteOrphanedPageAssets(page.content, updated.content, page.id).catch(
      (error) => console.error("Failed to clean up page images:", error),
    );
  }
  if (updated.visibility === "project")
    await publishPageUpdate(updated.projectId, updated.id);
  return updated;
}

export default updatePage;
