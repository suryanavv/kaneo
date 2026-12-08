import { sql } from "drizzle-orm";
import type db from "../database";

type Executor = Pick<typeof db, "execute">;

/** The page and every ancestor above it, nearest first. */
export async function pageAncestorIds(
  tx: Executor,
  pageId: string,
): Promise<string[]> {
  const result = await tx.execute<{ id: string }>(sql`
    WITH RECURSIVE ancestors(id, parent_id, depth) AS (
      SELECT id, parent_id, 0 FROM project_page WHERE id = ${pageId}
      UNION ALL
      SELECT p.id, p.parent_id, a.depth + 1
      FROM project_page p JOIN ancestors a ON p.id = a.parent_id
      WHERE a.depth < 64
    )
    SELECT id FROM ancestors ORDER BY depth`);
  return result.rows.map((row) => row.id);
}

/** The page and all pages nested under it, with depth relative to it. */
export async function pageSubtree(
  tx: Executor,
  pageId: string,
): Promise<{ id: string; createdBy: string | null; depth: number }[]> {
  const result = await tx.execute<{
    id: string;
    created_by: string | null;
    depth: number;
  }>(sql`
    WITH RECURSIVE subtree(id, created_by, depth) AS (
      SELECT id, created_by, 0 FROM project_page WHERE id = ${pageId}
      UNION ALL
      SELECT p.id, p.created_by, s.depth + 1
      FROM project_page p JOIN subtree s ON p.parent_id = s.id
      WHERE s.depth < 64
    )
    SELECT id, created_by, depth FROM subtree`);
  return result.rows.map((row) => ({
    id: row.id,
    createdBy: row.created_by,
    depth: Number(row.depth),
  }));
}
