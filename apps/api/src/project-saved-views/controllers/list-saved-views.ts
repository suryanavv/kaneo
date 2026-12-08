import { and, asc, eq, or } from "drizzle-orm";
import db from "../../database";
import { projectSavedViewTable } from "../../database/schema";

export default function listSavedViews(projectId: string, userId: string) {
  return db
    .select()
    .from(projectSavedViewTable)
    .where(
      and(
        eq(projectSavedViewTable.projectId, projectId),
        or(
          eq(projectSavedViewTable.shared, true),
          eq(projectSavedViewTable.createdBy, userId),
        ),
      ),
    )
    .orderBy(asc(projectSavedViewTable.name), asc(projectSavedViewTable.id));
}
