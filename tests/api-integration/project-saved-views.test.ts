import { createHash, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vite-plus/test";
import db, { schema } from "../../apps/api/src/database";
import { createApp } from "../../apps/api/src/index";
import { mockAnonymousSession, mockAuthenticatedSession } from "./helpers/auth";
import { resetTestDatabase } from "./helpers/database";
import {
  createProjectFixture,
  createWorkspaceMember,
} from "./helpers/fixtures";
import { addWorkspaceMember } from "./helpers/project-access/add-workspace-member";
import { restrictToProjects } from "./helpers/project-access/restrict-to-projects";

beforeEach(resetTestDatabase);

type User = typeof schema.userTable.$inferSelect;
type View = {
  id: string;
  name: string;
  shared: boolean;
  layout: string;
  createdBy: string | null;
  filters: Record<string, unknown>;
  sort: { field: string; direction: string };
  includeSubtasks: boolean | null;
};

const FILTERS = {
  status: null,
  priority: ["high"],
  assignee: ["someone"],
  dueDate: null,
  labels: ["label-1"],
  customFields: null,
};

function viewBody(overrides: object = {}) {
  return {
    name: "High priority",
    layout: "list",
    filters: FILTERS,
    sort: { field: "dueDate", direction: "asc" },
    ...overrides,
  };
}

async function setup() {
  const { user: owner, workspace } = await createWorkspaceMember({
    role: "owner",
  });
  const { project } = await createProjectFixture({ workspaceId: workspace.id });
  const { app } = createApp();
  const as = (user: User) => {
    mockAuthenticatedSession(user);
    const send = (method: string, path: string, body?: object) =>
      app.request(`/api/project-saved-view${path}`, {
        method,
        headers: { "Content-Type": "application/json" },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
    return {
      send,
      create: async (body: object = viewBody()) => {
        const response = await send("POST", `/project/${project.id}`, body);
        expect(response.status).toBe(200);
        return (await response.json()) as View;
      },
      list: async () => {
        const response = await send("GET", `/project/${project.id}`);
        expect(response.status).toBe(200);
        return (await response.json()) as View[];
      },
    };
  };
  return { owner, workspace, project, app, as };
}

describe("project saved views", () => {
  it("saves, lists, renames and deletes a personal view", async () => {
    const { owner, as } = await setup();
    const api = as(owner);

    const view = await api.create(viewBody({ includeSubtasks: false }));
    expect(view).toMatchObject({
      name: "High priority",
      shared: false,
      layout: "list",
      createdBy: owner.id,
      filters: FILTERS,
      sort: { field: "dueDate", direction: "asc" },
      includeSubtasks: false,
    });

    const renamed = await api.send("PUT", `/${view.id}`, { name: "Urgent" });
    expect(await renamed.json()).toMatchObject({ name: "Urgent" });
    expect((await api.list()).map((v) => v.name)).toEqual(["Urgent"]);

    expect((await api.send("DELETE", `/${view.id}`)).status).toBe(200);
    expect(await api.list()).toEqual([]);
  });

  it("accepts the table layout", async () => {
    const { owner, as } = await setup();
    const view = await as(owner).create(viewBody({ layout: "table" }));
    expect(view.layout).toBe("table");
  });

  it("rejects malformed views", async () => {
    const { owner, project, as } = await setup();
    const api = as(owner);
    const bad = [
      viewBody({ name: "  " }),
      viewBody({ layout: "spreadsheet" }),
      viewBody({ sort: { field: "secret", direction: "asc" } }),
      viewBody({ filters: { ...FILTERS, priority: "high" } }),
      viewBody({
        filters: { ...FILTERS, labels: Array.from({ length: 201 }, String) },
      }),
    ];
    for (const body of bad) {
      expect(
        (await api.send("POST", `/project/${project.id}`, body)).status,
      ).toBe(400);
    }
  });

  it("keeps personal views to their owner", async () => {
    const { owner, workspace, as } = await setup();
    const member = await addWorkspaceMember(workspace.id, "member");
    const view = await as(owner).create();

    const api = as(member);
    expect(await api.list()).toEqual([]);
    expect(
      (await api.send("PUT", `/${view.id}`, { name: "Mine" })).status,
    ).toBe(404);
    expect((await api.send("DELETE", `/${view.id}`)).status).toBe(404);
  });

  it("shows shared views to the project and limits changes to admins", async () => {
    const { owner, workspace, project, as } = await setup();
    const member = await addWorkspaceMember(workspace.id, "member");
    const viewer = await addWorkspaceMember(workspace.id, "viewer");
    const shared = await as(owner).create(viewBody({ shared: true }));

    for (const user of [member, viewer]) {
      const api = as(user);
      expect((await api.list()).map((v) => v.id)).toEqual([shared.id]);
      expect(
        (await api.send("PUT", `/${shared.id}`, { name: "Changed" })).status,
      ).toBe(403);
      expect((await api.send("DELETE", `/${shared.id}`)).status).toBe(403);
      expect(
        (
          await api.send(
            "POST",
            `/project/${project.id}`,
            viewBody({ shared: true }),
          )
        ).status,
      ).toBe(403);
    }

    // Viewers and members can still keep personal views.
    const personal = await as(viewer).create();
    expect(personal.shared).toBe(false);
    const share = await as(viewer).send("PUT", `/${personal.id}`, {
      shared: true,
    });
    expect(share.status).toBe(403);
  });

  it("lets only the creator share or unshare a view", async () => {
    const { owner, workspace, as } = await setup();
    const admin = await addWorkspaceMember(workspace.id, "admin");
    const view = await as(owner).create();

    const shared = await as(owner).send("PUT", `/${view.id}`, { shared: true });
    expect(await shared.json()).toMatchObject({ shared: true });

    // Another admin may edit the shared view, but not take it private.
    expect(
      (await as(admin).send("PUT", `/${view.id}`, { name: "Team" })).status,
    ).toBe(200);
    expect(
      (await as(admin).send("PUT", `/${view.id}`, { shared: false })).status,
    ).toBe(403);
    expect(
      (await as(owner).send("PUT", `/${view.id}`, { shared: false })).status,
    ).toBe(200);
    expect(await as(admin).list()).toEqual([]);
  });

  it("keeps restricted members and outsiders out", async () => {
    const { owner, workspace, project, as } = await setup();
    const member = await addWorkspaceMember(workspace.id, "member");
    const { project: other } = await createProjectFixture({
      workspaceId: workspace.id,
    });
    await restrictToProjects(workspace.id, member.id, [other.id]);
    const view = await as(owner).create(viewBody({ shared: true }));

    expect(
      (await as(member).send("GET", `/project/${project.id}`)).status,
    ).toBe(403);
    expect(
      (await as(member).send("PUT", `/${view.id}`, { name: "x" })).status,
    ).toBe(403);

    const outsider = await createWorkspaceMember({ role: "owner" });
    expect((await as(outsider.user).send("DELETE", `/${view.id}`)).status).toBe(
      404,
    );
  });

  it("applies API key scopes", async () => {
    const { owner, project, app } = await setup();
    mockAnonymousSession();
    const key = `kaneo_test_${randomUUID()}`;
    await db.insert(schema.apikeyTable).values({
      referenceId: owner.id,
      userId: owner.id,
      key: createHash("sha256").update(key).digest("base64url"),
      name: "scoped test key",
      createdAt: new Date(),
      updatedAt: new Date(),
      permissions: JSON.stringify({ task: ["read"] }),
      enabled: true,
    });
    const send = (body: object) =>
      app.request(`/api/project-saved-view/project/${project.id}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

    expect((await send(viewBody())).status).toBe(200);
    expect((await send(viewBody({ shared: true }))).status).toBe(403);
  });

  it("drops people and label filters when the project changes workspace", async () => {
    const { owner, workspace, project, as } = await setup();
    const member = await addWorkspaceMember(workspace.id, "member");
    const shared = await as(owner).create(viewBody({ shared: true }));
    await as(owner).create(viewBody({ name: "Owner's own" }));
    await as(member).create(viewBody({ name: "Member's own" }));

    const target = await createWorkspaceMember({ role: "owner" });
    await db.insert(schema.workspaceUserTable).values({
      workspaceId: target.workspace.id,
      userId: owner.id,
      role: "owner",
      joinedAt: new Date(),
    });
    mockAuthenticatedSession(owner);
    const { app } = createApp();
    const moved = await app.request(`/api/project/${project.id}/move`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ workspaceId: target.workspace.id }),
    });
    expect(moved.status).toBe(200);

    const rows = await db
      .select()
      .from(schema.projectSavedViewTable)
      .where(eq(schema.projectSavedViewTable.projectId, project.id));
    // The member isn't in the target workspace, so their view is gone.
    expect(rows.map((row) => row.name).sort()).toEqual([
      "High priority",
      "Owner's own",
    ]);
    const kept = rows.find((row) => row.id === shared.id);
    expect(kept?.filters).toMatchObject({
      priority: ["high"],
      assignee: null,
      labels: null,
    });
  });
});
