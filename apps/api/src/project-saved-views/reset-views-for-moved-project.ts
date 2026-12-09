import { and, eq, notInArray, or, isNull, sql } from "drizzle-orm";
import { schema } from "../database";
import type { DbOrTx } from "../project-access/db-or-tx";

/**
 * People and labels belong to the old workspace, so a moved project's views
 * drop those filters. Personal views of people outside the new workspace go.
 */
export async function resetViewsForMovedProject(
  database: DbOrTx,
  projectId: string,
  targetWorkspaceId: string,
) {
  const views = schema.projectSavedViewTable;
  await database
    .delete(views)
    .where(
      and(
        eq(views.projectId, projectId),
        eq(views.shared, false),
        or(
          isNull(views.createdBy),
          notInArray(
            views.createdBy,
            database
              .select({ userId: schema.workspaceUserTable.userId })
              .from(schema.workspaceUserTable)
              .where(
                eq(schema.workspaceUserTable.workspaceId, targetWorkspaceId),
              ),
          ),
        ),
      ),
    );
  await database
    .update(views)
    .set({
      filters: sql`${views.filters} || '{"assignee":null,"labels":null}'::jsonb`,
    })
    .where(eq(views.projectId, projectId));
}
