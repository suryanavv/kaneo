import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import db from "../../database";
import {
  projectPageTable,
  projectTable,
  workspaceTable,
} from "../../database/schema";
import { escapeLikePattern } from "../like-pattern";

/**
 * Pages matching the query in their title or content. Private pages only match
 * for their creator. Content comes back as a short excerpt around the match.
 */
export async function searchPages({
  query,
  userId,
  workspaceFilter,
  projectId,
  limit,
}: {
  query: string;
  userId: string;
  workspaceFilter: SQL | undefined;
  projectId?: string;
  limit: number;
}) {
  const pattern = `%${escapeLikePattern(query.toLowerCase())}%`;
  const needle = query.toLowerCase();
  const relevance = sql<number>`
    CASE WHEN LOWER(${projectPageTable.title}) LIKE ${pattern} THEN 3 ELSE 2 END
  `;
  const excerpt = sql<string>`substring(${projectPageTable.content} from greatest(position(${needle} in lower(${projectPageTable.content})) - 80, 1) for 240)`;

  const rows = await db
    .select({
      id: projectPageTable.id,
      title: projectPageTable.title,
      excerpt,
      projectId: projectPageTable.projectId,
      projectName: projectTable.name,
      projectSlug: projectTable.slug,
      workspaceId: projectTable.workspaceId,
      workspaceName: workspaceTable.name,
      createdAt: projectPageTable.createdAt,
      relevanceScore: relevance.as("relevanceScore"),
    })
    .from(projectPageTable)
    .innerJoin(projectTable, eq(projectPageTable.projectId, projectTable.id))
    .innerJoin(workspaceTable, eq(projectTable.workspaceId, workspaceTable.id))
    .where(
      and(
        workspaceFilter,
        projectId ? eq(projectPageTable.projectId, projectId) : undefined,
        or(
          eq(projectPageTable.visibility, "project"),
          eq(projectPageTable.createdBy, userId),
        ),
        or(
          ilike(projectPageTable.title, pattern),
          ilike(projectPageTable.content, pattern),
        ),
      ),
    )
    .orderBy(desc(relevance), desc(projectPageTable.updatedAt))
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    type: "page" as const,
    title: row.title,
    content: row.excerpt || undefined,
    projectId: row.projectId,
    projectName: row.projectName,
    projectSlug: row.projectSlug,
    workspaceId: row.workspaceId,
    workspaceName: row.workspaceName,
    createdAt: row.createdAt,
    relevanceScore: row.relevanceScore,
  }));
}
