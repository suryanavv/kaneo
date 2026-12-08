import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../../database";
import { projectPageTable } from "../../database/schema";
import type { ProjectPage } from "../load-visible-page";
import { publishPageUpdate } from "../publish-page-event";

async function setPageLock(page: ProjectPage, locked: boolean) {
  const [updated] = await db
    .update(projectPageTable)
    .set({ lockedAt: locked ? new Date() : null })
    .where(eq(projectPageTable.id, page.id))
    .returning();
  if (!updated) throw new HTTPException(404, { message: "Page not found" });
  if (updated.visibility === "project")
    await publishPageUpdate(updated.projectId, updated.id);
  return updated;
}

export default setPageLock;
