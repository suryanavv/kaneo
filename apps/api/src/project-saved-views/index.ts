import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { requireEntitlement } from "../billing/require-entitlement-middleware";
import {
  apiRouter,
  createRoute,
  errorResponse,
  jsonResponse,
  z,
} from "../openapi";
import {
  hasWorkspacePermission,
  requireWorkspacePermission,
} from "../utils/require-workspace-permission";
import { workspaceAccess } from "../utils/workspace-access-middleware";
import { assertCanChangeView } from "./assert-can-change-view";
import createSavedView from "./controllers/create-saved-view";
import deleteSavedView from "./controllers/delete-saved-view";
import listSavedViews from "./controllers/list-saved-views";
import updateSavedView from "./controllers/update-saved-view";
import { loadSavedView } from "./load-saved-view";
import { savedViewListSchema, savedViewSchema } from "./response";
import {
  createSavedViewBody,
  projectIdParam,
  savedViewParam,
  updateSavedViewBody,
} from "./schema";

const TAGS = ["Project saved views"];
const viewAccess = () => workspaceAccess.fromProjectSavedView("id");
const canRead = () => requireWorkspacePermission({ task: ["read"] });
const noAccess = errorResponse(
  "No access to the project, or missing the required permission",
);
const notFound = errorResponse(
  "Saved view not found, or it is someone else's personal view",
);
const json = <T>(schema: T) => ({
  required: true,
  content: { "application/json": { schema } },
});

async function requireProjectUpdate(c: Context, message: string) {
  if (!(await hasWorkspacePermission(c, { project: ["update"] })))
    throw new HTTPException(403, { message });
}

const listRoute = createRoute({
  method: "get",
  operationId: "listProjectSavedViews",
  path: "/project/{projectId}",
  tags: TAGS,
  summary: "List saved views",
  description:
    "List the project's shared views and your personal views, ordered by name.",
  middleware: [workspaceAccess.fromProject("projectId"), canRead()] as const,
  request: { params: projectIdParam },
  responses: {
    200: jsonResponse("Saved views", savedViewListSchema),
    403: noAccess,
    404: errorResponse("Project not found"),
  },
});

const createRouteDef = createRoute({
  method: "post",
  operationId: "createProjectSavedView",
  path: "/project/{projectId}",
  tags: TAGS,
  summary: "Create saved view",
  description:
    "Save a named set of filters, sort and layout. Anyone who can read the project's tasks can save personal views; shared views need `project:update`.",
  middleware: [
    workspaceAccess.fromProject("projectId"),
    canRead(),
    requireEntitlement,
  ] as const,
  request: { params: projectIdParam, body: json(createSavedViewBody) },
  responses: {
    200: jsonResponse("The saved view", savedViewSchema),
    400: errorResponse("Invalid body, or too many views"),
    403: noAccess,
    404: errorResponse("Project not found"),
  },
});

const updateRoute = createRoute({
  method: "put",
  operationId: "updateProjectSavedView",
  path: "/{id}",
  tags: TAGS,
  summary: "Update saved view",
  description:
    "Rename a view, replace its filters, sort or layout, or share it. Personal views can only be changed by their creator; shared views need `project:update`.",
  middleware: [viewAccess(), canRead(), requireEntitlement] as const,
  request: { params: savedViewParam, body: json(updateSavedViewBody) },
  responses: {
    200: jsonResponse("The updated view", savedViewSchema),
    400: errorResponse("Invalid body"),
    403: noAccess,
    404: notFound,
  },
});

const deleteRoute = createRoute({
  method: "delete",
  operationId: "deleteProjectSavedView",
  path: "/{id}",
  tags: TAGS,
  summary: "Delete saved view",
  description:
    "Delete a view. Personal views can only be deleted by their creator; shared views need `project:update`.",
  middleware: [viewAccess(), canRead()] as const,
  request: { params: savedViewParam },
  responses: {
    200: jsonResponse("The deleted view's id", z.object({ id: z.string() })),
    403: noAccess,
    404: notFound,
  },
});

const projectSavedViews = apiRouter()
  .openapi(listRoute, async (c) => {
    const { projectId } = c.req.valid("param");
    return c.json(await listSavedViews(projectId, c.get("userId")), 200);
  })
  .openapi(createRouteDef, async (c) => {
    const { projectId } = c.req.valid("param");
    const body = c.req.valid("json");
    if (body.shared)
      await requireProjectUpdate(
        c,
        "Creating a shared view needs the project:update permission",
      );
    return c.json(await createSavedView(projectId, c.get("userId"), body), 200);
  })
  .openapi(updateRoute, async (c) => {
    const view = await loadSavedView(c, c.req.valid("param").id);
    const body = c.req.valid("json");
    await assertCanChangeView(c, view);
    if (body.shared !== undefined && body.shared !== view.shared) {
      if (view.createdBy !== c.get("userId"))
        throw new HTTPException(403, {
          message: "Only the view's creator can share or unshare it",
        });
      await requireProjectUpdate(
        c,
        "Sharing a view needs the project:update permission",
      );
    }
    return c.json(await updateSavedView(view, body), 200);
  })
  .openapi(deleteRoute, async (c) => {
    const view = await loadSavedView(c, c.req.valid("param").id);
    await assertCanChangeView(c, view);
    return c.json(await deleteSavedView(view), 200);
  });

export default projectSavedViews;
