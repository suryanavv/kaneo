import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { z } from "../../openapi";
import db from "../../database";
import { projectSavedViewTable } from "../../database/schema";
import type { SavedView } from "../load-saved-view";
import { publishSavedViewsUpdate } from "../publish-saved-view-event";
import type { updateSavedViewBody } from "../schema";

export default async function updateSavedView(
  view: SavedView,
  body: z.infer<typeof updateSavedViewBody>,
) {
  const [updated] = await db
    .update(projectSavedViewTable)
    .set(body)
    .where(eq(projectSavedViewTable.id, view.id))
    .returning();
  if (!updated)
    throw new HTTPException(404, { message: "Saved view not found" });
  if (view.shared || updated.shared)
    await publishSavedViewsUpdate(view.projectId);
  return updated;
}
