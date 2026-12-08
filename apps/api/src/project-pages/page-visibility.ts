import { and, eq, isNull, or, type SQL } from "drizzle-orm";
import { projectPageTable } from "../database/schema";

type VisibilityFields = { visibility: string; createdBy: string | null };

// A private page whose creator is gone stays reachable by project managers so
// it can be cleaned up instead of becoming invisible data.
export function canSeePage(
  page: VisibilityFields,
  userId: string,
  canManageProject: boolean,
) {
  if (page.visibility !== "private") return true;
  if (page.createdBy) return page.createdBy === userId;
  return canManageProject;
}

export function visiblePagesCondition(
  userId: string,
  canManageProject: boolean,
): SQL {
  const conditions = [
    eq(projectPageTable.visibility, "project"),
    eq(projectPageTable.createdBy, userId),
  ];
  if (canManageProject) {
    conditions.push(
      and(
        eq(projectPageTable.visibility, "private"),
        isNull(projectPageTable.createdBy),
      ) as SQL,
    );
  }
  return or(...conditions) as SQL;
}
