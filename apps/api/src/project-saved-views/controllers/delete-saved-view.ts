import { eq } from "drizzle-orm";
import db from "../../database";
import { projectSavedViewTable } from "../../database/schema";
import type { SavedView } from "../load-saved-view";
import { publishSavedViewsUpdate } from "../publish-saved-view-event";

export default async function deleteSavedView(view: SavedView) {
  await db
    .delete(projectSavedViewTable)
    .where(eq(projectSavedViewTable.id, view.id));
  if (view.shared) await publishSavedViewsUpdate(view.projectId);
  return { id: view.id };
}
