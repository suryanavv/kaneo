import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import db from "../database";
import { projectSavedViewTable } from "../database/schema";

export type SavedView = typeof projectSavedViewTable.$inferSelect;

/** A shared view, or one of the caller's personal views. Others are 404s. */
export async function loadSavedView(c: Context, id: string) {
  const [view] = await db
    .select()
    .from(projectSavedViewTable)
    .where(eq(projectSavedViewTable.id, id))
    .limit(1);
  if (!view || (!view.shared && view.createdBy !== c.get("userId")))
    throw new HTTPException(404, { message: "Saved view not found" });
  return view;
}
