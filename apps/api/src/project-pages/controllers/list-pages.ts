import { and, asc, eq, getTableColumns } from "drizzle-orm";
import db from "../../database";
import { projectPageTable } from "../../database/schema";
import { visiblePagesCondition } from "../page-visibility";

async function listPages(
  projectId: string,
  userId: string,
  canManageProject: boolean,
) {
  const { content: _content, ...summary } = getTableColumns(projectPageTable);
  return db
    .select(summary)
    .from(projectPageTable)
    .where(
      and(
        eq(projectPageTable.projectId, projectId),
        visiblePagesCondition(userId, canManageProject),
      ),
    )
    .orderBy(asc(projectPageTable.position), asc(projectPageTable.createdAt));
}

export default listPages;
