import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { hasWorkspacePermission } from "../utils/require-workspace-permission";

/**
 * Personal views belong to their creator. Shared views are project settings,
 * so changing one (or sharing a view) needs `project:update`.
 */
export async function assertCanChangeView(
  c: Context,
  view: { shared: boolean; createdBy: string | null },
) {
  if (!view.shared) {
    if (view.createdBy === c.get("userId")) return;
    throw new HTTPException(404, { message: "Saved view not found" });
  }
  if (await hasWorkspacePermission(c, { project: ["update"] })) return;
  throw new HTTPException(403, {
    message: "Changing a shared view needs the project:update permission",
  });
}
