import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { requireEntitlement } from "../billing/require-entitlement-middleware";
import {
  apiRouter,
  createRoute,
  errorResponse,
  jsonResponse,
} from "../openapi";
import { normalizeApiServerUrl } from "../utils/openapi-spec";
import {
  hasWorkspacePermission,
  requireWorkspacePermission,
} from "../utils/require-workspace-permission";
import { workspaceAccess } from "../utils/workspace-access-middleware";
import createPage from "./controllers/create-page";
import deletePage from "./controllers/delete-page";
import listPages from "./controllers/list-pages";
import movePage from "./controllers/move-page";
import {
  createPageImageUpload,
  finalizePageImageUpload,
} from "./controllers/page-image-upload";
import setPageLock from "./controllers/set-page-lock";
import setPageVisibility from "./controllers/set-page-visibility";
import updatePage from "./controllers/update-page";
import { loadVisiblePage } from "./load-visible-page";
import {
  pageAssetSchema,
  pageImageUploadSchema,
  pageListSchema,
  pageSchema,
} from "./response";
import {
  createPageBody,
  finalizePageImageUploadBody,
  movePageBody,
  pageImageUploadBody,
  pageLockBody,
  pageParam,
  pageVisibilityBody,
  projectIdParam,
  updatePageBody,
} from "./schema";

const TAGS = ["Project pages"];
const pageAccess = () => workspaceAccess.fromProjectPage("id");
const canRead = () => requireWorkspacePermission({ task: ["read"] });
const canEdit = () => requireWorkspacePermission({ task: ["update"] });
const noAccess = errorResponse(
  "No access to the project, or missing the required task permission",
);
const notFound = errorResponse(
  "Page not found, or it is a private page of someone else",
);
const json = <T>(schema: T) => ({
  required: true,
  content: { "application/json": { schema } },
});

function canManageProject(c: Context) {
  return hasWorkspacePermission(c, { project: ["update"] });
}

const listPagesRoute = createRoute({
  method: "get",
  operationId: "listProjectPages",
  path: "/project/{projectId}",
  tags: TAGS,
  summary: "List pages",
  description:
    "List the project's pages you can see, without their content. Build the tree from `parentId` and `position`.",
  middleware: [
    workspaceAccess.fromProject("projectId"),
    requireWorkspacePermission({ task: ["read"] }),
  ] as const,
  request: { params: projectIdParam },
  responses: {
    200: jsonResponse("Pages ordered by position", pageListSchema),
    403: noAccess,
    404: errorResponse("Project not found"),
  },
});

const createPageRoute = createRoute({
  method: "post",
  operationId: "createProjectPage",
  path: "/project/{projectId}",
  tags: TAGS,
  summary: "Create page",
  description:
    "Create a page at the end of the top level, or under `parentId`. Sub-pages take their parent's visibility.",
  middleware: [
    workspaceAccess.fromProject("projectId"),
    requireWorkspacePermission({ task: ["update"] }),
    requireEntitlement,
  ] as const,
  request: { params: projectIdParam, body: json(createPageBody) },
  responses: {
    200: jsonResponse("The created page", pageSchema),
    400: errorResponse("Invalid body, or nested too deep"),
    403: noAccess,
    404: errorResponse("Project or parent page not found"),
  },
});

const getPageRoute = createRoute({
  method: "get",
  operationId: "getProjectPage",
  path: "/{id}",
  tags: TAGS,
  summary: "Get page",
  description: "Get a page with its markdown content.",
  middleware: [pageAccess(), canRead()] as const,
  request: { params: pageParam },
  responses: {
    200: jsonResponse("The page", pageSchema),
    403: noAccess,
    404: notFound,
  },
});

const updatePageRoute = createRoute({
  method: "put",
  operationId: "updateProjectPage",
  path: "/{id}",
  tags: TAGS,
  summary: "Update page",
  description:
    "Update a page's title, icon or content. Send the `version` you last read; if someone saved since, the update is refused with 409 `PAGE_VERSION_CONFLICT`. Locked pages are refused with 409 `PAGE_LOCKED`.",
  middleware: [pageAccess(), canEdit(), requireEntitlement] as const,
  request: { params: pageParam, body: json(updatePageBody) },
  responses: {
    200: jsonResponse("The updated page", pageSchema),
    400: errorResponse("Invalid body"),
    403: noAccess,
    404: notFound,
    409: errorResponse("The page is locked, or changed since `version`"),
  },
});

const movePageRoute = createRoute({
  method: "put",
  operationId: "moveProjectPage",
  path: "/{id}/move",
  tags: TAGS,
  summary: "Move page",
  description:
    "Move a page, with everything under it, to a new parent and position.",
  middleware: [pageAccess(), canEdit()] as const,
  request: { params: pageParam, body: json(movePageBody) },
  responses: {
    200: jsonResponse("The moved page", pageSchema),
    400: errorResponse(
      "The move would nest a page in itself, too deep, or mix private and shared pages",
    ),
    403: noAccess,
    404: notFound,
  },
});

const setVisibilityRoute = createRoute({
  method: "put",
  operationId: "setProjectPageVisibility",
  path: "/{id}/visibility",
  tags: TAGS,
  summary: "Set page visibility",
  description:
    "Make a top-level page and everything under it private to you, or share it with the project. Only the page's creator can do this.",
  middleware: [pageAccess(), canEdit()] as const,
  request: { params: pageParam, body: json(pageVisibilityBody) },
  responses: {
    200: jsonResponse("The updated page", pageSchema),
    400: errorResponse("The page is not a top-level page"),
    403: errorResponse("You did not create this page"),
    404: notFound,
    409: errorResponse("Other people created pages inside this one"),
  },
});

const setLockRoute = createRoute({
  method: "put",
  operationId: "setProjectPageLock",
  path: "/{id}/lock",
  tags: TAGS,
  summary: "Lock or unlock page",
  description:
    "Lock a page to prevent accidental edits. Anyone who can edit pages can unlock it.",
  middleware: [pageAccess(), canEdit()] as const,
  request: { params: pageParam, body: json(pageLockBody) },
  responses: {
    200: jsonResponse("The updated page", pageSchema),
    403: noAccess,
    404: notFound,
  },
});

const deletePageRoute = createRoute({
  method: "delete",
  operationId: "deleteProjectPage",
  path: "/{id}",
  tags: TAGS,
  summary: "Delete page",
  description:
    "Delete a page and every page under it. Allowed for the page's creator, or anyone with task:delete.",
  middleware: [pageAccess(), canEdit()] as const,
  request: { params: pageParam },
  responses: {
    200: jsonResponse("The deleted page", pageSchema),
    403: errorResponse("You did not create this page and lack task:delete"),
    404: notFound,
  },
});

const createImageUploadRoute = createRoute({
  method: "put",
  operationId: "createProjectPageImageUpload",
  path: "/{id}/image-upload",
  tags: TAGS,
  summary: "Create page image upload URL",
  description:
    "Get a presigned URL for an image or file used in a page. PUT the bytes to it, then call the finalize route.",
  middleware: [pageAccess(), canEdit(), requireEntitlement] as const,
  request: { params: pageParam, body: json(pageImageUploadBody) },
  responses: {
    200: jsonResponse("The presigned upload", pageImageUploadSchema),
    400: errorResponse("Unsupported content type, or the file is too large"),
    403: noAccess,
    404: notFound,
    503: errorResponse("Uploads are not configured on this instance"),
  },
});

const finalizeImageUploadRoute = createRoute({
  method: "post",
  operationId: "finalizeProjectPageImageUpload",
  path: "/{id}/image-upload/finalize",
  tags: TAGS,
  summary: "Finalize page image upload",
  description:
    "Record an uploaded file as a private page asset and return the URL to reference it by.",
  middleware: [pageAccess(), canEdit(), requireEntitlement] as const,
  request: { params: pageParam, body: json(finalizePageImageUploadBody) },
  responses: {
    200: jsonResponse("The stored asset", pageAssetSchema),
    400: errorResponse(
      "Invalid upload, or the key does not belong to this page",
    ),
    403: noAccess,
    404: notFound,
  },
});

const projectPages = apiRouter()
  .openapi(listPagesRoute, async (c) => {
    const { projectId } = c.req.valid("param");
    const pages = await listPages(
      projectId,
      c.get("userId"),
      await canManageProject(c),
    );
    return c.json(pages, 200);
  })
  .openapi(createPageRoute, async (c) => {
    const { projectId } = c.req.valid("param");
    const page = await createPage({
      ...c.req.valid("json"),
      projectId,
      userId: c.get("userId"),
      canManageProject: await canManageProject(c),
    });
    return c.json(page, 200);
  })
  .openapi(getPageRoute, async (c) =>
    c.json(await loadVisiblePage(c, c.req.valid("param").id), 200),
  )
  .openapi(updatePageRoute, async (c) => {
    const page = await loadVisiblePage(c, c.req.valid("param").id);
    return c.json(
      await updatePage(page, c.get("userId"), c.req.valid("json")),
      200,
    );
  })
  .openapi(movePageRoute, async (c) => {
    const page = await loadVisiblePage(c, c.req.valid("param").id);
    const moved = await movePage(
      page,
      c.get("userId"),
      await canManageProject(c),
      c.req.valid("json"),
    );
    return c.json(moved, 200);
  })
  .openapi(setVisibilityRoute, async (c) => {
    const page = await loadVisiblePage(c, c.req.valid("param").id);
    const { visibility } = c.req.valid("json");
    return c.json(
      await setPageVisibility(page, c.get("userId"), visibility),
      200,
    );
  })
  .openapi(setLockRoute, async (c) => {
    const page = await loadVisiblePage(c, c.req.valid("param").id);
    return c.json(await setPageLock(page, c.req.valid("json").locked), 200);
  })
  .openapi(deletePageRoute, async (c) => {
    const page = await loadVisiblePage(c, c.req.valid("param").id);
    const isCreator = page.createdBy === c.get("userId");
    if (!isCreator && !(await hasWorkspacePermission(c, { task: ["delete"] })))
      throw new HTTPException(403, {
        message:
          "Only the page's creator or someone with task:delete can delete it",
      });
    return c.json(await deletePage(page), 200);
  })
  .openapi(createImageUploadRoute, async (c) => {
    const page = await loadVisiblePage(c, c.req.valid("param").id);
    return c.json(await createPageImageUpload(page, c.req.valid("json")), 200);
  })
  .openapi(finalizeImageUploadRoute, async (c) => {
    const page = await loadVisiblePage(c, c.req.valid("param").id);
    const asset = await finalizePageImageUpload(
      page,
      c.get("userId"),
      c.req.valid("json"),
    );
    const apiBaseUrl = normalizeApiServerUrl(
      process.env.KANEO_API_URL || new URL(c.req.url).origin,
    );
    return c.json(
      { id: asset.id, url: `${apiBaseUrl}/asset/${asset.id}` },
      200,
    );
  });

export default projectPages;
