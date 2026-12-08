import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { assertProjectAccess } from "../project-access/assert-project-access";
import { resolveAssetBearerOrCookie } from "./authenticate-api-request";
import { validateWorkspaceAccess } from "./validate-workspace-access";
import { workspacePermissionGrants } from "./workspace-permission-grants";

type AssetAccessTarget = {
  workspaceId: string;
  projectId: string;
  isPublic: boolean | null;
  /** Archived workspaces keep members out and stop sharing public assets. */
  workspaceArchived?: boolean;
  surface: string;
  createdBy?: string | null;
  /** Set for assets embedded in a project page. */
  pageVisibility?: string | null;
  pageCreatedBy?: string | null;
};

/** Only description assets belong to the public project representation. */
export function isPublicAsset(asset: AssetAccessTarget): boolean {
  return asset.isPublic === true && asset.surface === "description";
}

export async function authorizeAssetAccess(
  c: Context,
  asset: AssetAccessTarget,
): Promise<void> {
  if (isPublicAsset(asset)) {
    if (!asset.workspaceArchived) return;
    throw new HTTPException(404, { message: "Asset not found" });
  }

  const { userId, apiKeyId, apiKeyPermissions } =
    await resolveAssetBearerOrCookie(c);
  await validateWorkspaceAccess(userId, asset.workspaceId, apiKeyId, {
    notFoundMessage: "Asset not found",
  });
  if (asset.surface.startsWith("draft") && asset.createdBy !== userId)
    throw new HTTPException(403, {
      message: "Staged uploads are private to their owner",
    });
  await assertProjectAccess(userId, asset.projectId);
  if (asset.surface === "page" && asset.pageVisibility === "private") {
    // Same rule as the page itself: only its creator, or project managers
    // once the creator is gone.
    const visible = asset.pageCreatedBy
      ? asset.pageCreatedBy === userId
      : (
          await workspacePermissionGrants(userId, {
            apiKeyPermissions,
            workspaceIds: [asset.workspaceId],
          })
        ).allows(asset.workspaceId, { project: ["update"] });
    if (!visible) throw new HTTPException(404, { message: "Asset not found" });
  }
  const grants = await workspacePermissionGrants(userId, {
    apiKeyPermissions,
    workspaceIds: [asset.workspaceId],
  });
  // Drafts are the uploader's task-creation preview, before a task exists.
  const permissions = {
    task: [asset.surface.startsWith("draft") ? "create" : "read"],
  };
  if (!grants.allows(asset.workspaceId, permissions)) {
    throw new HTTPException(403, { message: "Insufficient asset permissions" });
  }
}
