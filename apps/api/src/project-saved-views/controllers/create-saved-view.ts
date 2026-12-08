import { and, count, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { z } from "../../openapi";
import db from "../../database";
import { projectSavedViewTable } from "../../database/schema";
import { publishSavedViewsUpdate } from "../publish-saved-view-event";
import { type createSavedViewBody, SAVED_VIEWS_PER_OWNER_MAX } from "../schema";

export default async function createSavedView(
  projectId: string,
  userId: string,
  body: z.infer<typeof createSavedViewBody>,
) {
  const [{ total } = { total: 0 }] = await db
    .select({ total: count() })
    .from(projectSavedViewTable)
    .where(
      and(
        eq(projectSavedViewTable.projectId, projectId),
        eq(projectSavedViewTable.createdBy, userId),
      ),
    );
  if (total >= SAVED_VIEWS_PER_OWNER_MAX)
    throw new HTTPException(400, {
      message: `You can save up to ${SAVED_VIEWS_PER_OWNER_MAX} views per project`,
    });

  const [view] = await db
    .insert(projectSavedViewTable)
    .values({ ...body, projectId, createdBy: userId })
    .returning();
  if (!view) throw new HTTPException(500, { message: "Failed to save view" });
  if (view.shared) await publishSavedViewsUpdate(projectId);
  return view;
}
