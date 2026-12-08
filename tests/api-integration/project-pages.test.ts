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
type Page = {
  id: string;
  parentId: string | null;
  title: string;
  content: string;
  position: number;
  visibility: "project" | "private";
  lockedAt: string | null;
  version: number;
};

async function setup() {
  const { user: owner, workspace } = await createWorkspaceMember({
    role: "owner",
  });
  const { project } = await createProjectFixture({ workspaceId: workspace.id });
  const { app } = createApp();
  const as = (user: User) => {
    mockAuthenticatedSession(user);
    const send = (method: string, path: string, body?: object) =>
      app.request(`/api${path}`, {
        method,
        headers: { "Content-Type": "application/json" },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
    return {
      send,
      create: async (body: object) => {
        const response = await send(
          "POST",
          `/project-page/project/${project.id}`,
          body,
        );
        expect(response.status).toBe(200);
        return (await response.json()) as Page;
      },
      list: async () => {
        const response = await send(
          "GET",
          `/project-page/project/${project.id}`,
        );
        expect(response.status).toBe(200);
        return (await response.json()) as Page[];
      },
    };
  };
  return { owner, workspace, project, app, as };
}

describe("project pages", () => {
  it("creates, nests, reads and updates pages", async () => {
    const { owner, as } = await setup();
    const api = as(owner);

    const parent = await api.create({ title: "Handbook", content: "# Hi" });
    const child = await api.create({
      title: "Onboarding",
      parentId: parent.id,
    });
    expect(child).toMatchObject({
      parentId: parent.id,
      visibility: "project",
      position: 0,
      version: 1,
    });

    const list = await api.list();
    expect(list.map((page) => page.title).sort()).toEqual([
      "Handbook",
      "Onboarding",
    ]);
    expect(list[0]).not.toHaveProperty("content");

    const updated = await api.send("PUT", `/project-page/${parent.id}`, {
      content: "# Updated",
      version: 1,
    });
    expect(updated.status).toBe(200);
    expect(await updated.json()).toMatchObject({
      content: "# Updated",
      version: 2,
    });

    const read = await api.send("GET", `/project-page/${parent.id}`);
    expect(await read.json()).toMatchObject({ title: "Handbook", version: 2 });
  });

  it("refuses an update based on a stale version", async () => {
    const { owner, as } = await setup();
    const api = as(owner);
    const page = await api.create({ title: "Spec" });
    await api.send("PUT", `/project-page/${page.id}`, {
      content: "first",
      version: 1,
    });

    const stale = await api.send("PUT", `/project-page/${page.id}`, {
      content: "second",
      version: 1,
    });
    expect(stale.status).toBe(409);
    expect(await stale.json()).toMatchObject({ code: "PAGE_VERSION_CONFLICT" });
    const [row] = await db
      .select()
      .from(schema.projectPageTable)
      .where(eq(schema.projectPageTable.id, page.id));
    expect(row?.content).toBe("first");
  });

  it("blocks edits to a locked page until it is unlocked", async () => {
    const { owner, as } = await setup();
    const api = as(owner);
    const page = await api.create({ title: "Policy" });

    await api.send("PUT", `/project-page/${page.id}/lock`, { locked: true });
    const blocked = await api.send("PUT", `/project-page/${page.id}`, {
      content: "edit",
      version: 1,
    });
    expect(blocked.status).toBe(409);
    expect(await blocked.json()).toMatchObject({ code: "PAGE_LOCKED" });

    await api.send("PUT", `/project-page/${page.id}/lock`, { locked: false });
    const allowed = await api.send("PUT", `/project-page/${page.id}`, {
      content: "edit",
      version: 1,
    });
    expect(allowed.status).toBe(200);
  });

  it("moves pages, reorders siblings and refuses cycles", async () => {
    const { owner, as } = await setup();
    const api = as(owner);
    const a = await api.create({ title: "A" });
    const b = await api.create({ title: "B" });
    const c = await api.create({ title: "C", parentId: a.id });

    const reorder = await api.send("PUT", `/project-page/${b.id}/move`, {
      parentId: null,
      position: 0,
    });
    expect(reorder.status).toBe(200);
    const roots = (await api.list())
      .filter((page) => !page.parentId)
      .sort((x, y) => x.position - y.position)
      .map((page) => page.title);
    expect(roots).toEqual(["B", "A"]);

    const cycle = await api.send("PUT", `/project-page/${a.id}/move`, {
      parentId: c.id,
      position: 0,
    });
    expect(cycle.status).toBe(400);
    expect(await cycle.json()).toMatchObject({ code: "PAGE_MOVE_CYCLE" });

    const nest = await api.send("PUT", `/project-page/${b.id}/move`, {
      parentId: c.id,
      position: 0,
    });
    expect(nest.status).toBe(200);
    expect(await nest.json()).toMatchObject({ parentId: c.id });
  });

  it("deletes a page with everything under it", async () => {
    const { owner, as } = await setup();
    const api = as(owner);
    const parent = await api.create({ title: "Parent" });
    await api.create({ title: "Child", parentId: parent.id });

    expect(
      (await api.send("DELETE", `/project-page/${parent.id}`)).status,
    ).toBe(200);
    expect(await api.list()).toEqual([]);
  });
});

describe("project page visibility", () => {
  it("hides private pages from everyone but their creator", async () => {
    const { owner, workspace, project, as } = await setup();
    const member = await addWorkspaceMember(workspace.id, "member");
    const secret = await as(owner).create({
      title: "Secret plans",
      content: "launch codes",
      visibility: "private",
    });
    const child = await as(owner).create({
      title: "Secret child",
      parentId: secret.id,
      visibility: "project",
    });
    expect(child.visibility).toBe("private");

    const memberApi = as(member);
    expect(await memberApi.list()).toEqual([]);
    for (const path of [
      `/project-page/${secret.id}`,
      `/project-page/${child.id}`,
    ]) {
      const response = await memberApi.send("GET", path);
      expect(response.status).toBe(404);
      expect(await response.text()).not.toContain("launch codes");
    }
    expect(
      (
        await memberApi.send("PUT", `/project-page/${secret.id}`, {
          content: "x",
          version: 1,
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await memberApi.send("POST", `/project-page/project/${project.id}`, {
          title: "Sneaky",
          parentId: secret.id,
        })
      ).status,
    ).toBe(404);

    const search = await memberApi.send(
      "GET",
      `/search?q=launch&type=pages&workspaceId=${workspace.id}`,
    );
    expect(search.status).toBe(200);
    expect((await search.json()).results).toEqual([]);

    const ownerSearch = await as(owner).send(
      "GET",
      `/search?q=launch&type=pages&workspaceId=${workspace.id}`,
    );
    expect((await ownerSearch.json()).results).toEqual([
      expect.objectContaining({ id: secret.id, type: "page" }),
    ]);
  });

  it("lets only the creator share a private page, with its sub-pages", async () => {
    const { owner, workspace, as } = await setup();
    const member = await addWorkspaceMember(workspace.id, "member");
    const page = await as(owner).create({
      title: "Draft",
      visibility: "private",
    });
    await as(owner).create({ title: "Draft child", parentId: page.id });

    // The member cannot even see it, so it reads as missing.
    expect(
      (
        await as(member).send("PUT", `/project-page/${page.id}/visibility`, {
          visibility: "project",
        })
      ).status,
    ).toBe(404);

    const shared = await as(owner).send(
      "PUT",
      `/project-page/${page.id}/visibility`,
      { visibility: "project" },
    );
    expect(shared.status).toBe(200);
    expect((await as(member).list()).map((p) => p.title).sort()).toEqual([
      "Draft",
      "Draft child",
    ]);
  });

  it("won't make a page private when others wrote pages inside it", async () => {
    const { owner, workspace, as } = await setup();
    const member = await addWorkspaceMember(workspace.id, "member");
    const page = await as(owner).create({ title: "Team notes" });
    await as(member).create({ title: "My notes", parentId: page.id });

    const response = await as(owner).send(
      "PUT",
      `/project-page/${page.id}/visibility`,
      { visibility: "private" },
    );
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({
      code: "PAGE_HAS_OTHER_AUTHORS",
    });
  });

  it("refuses nesting a shared page under a private one", async () => {
    const { owner, as } = await setup();
    const api = as(owner);
    const privatePage = await api.create({
      title: "Mine",
      visibility: "private",
    });
    const shared = await api.create({ title: "Ours" });

    const response = await api.send("PUT", `/project-page/${shared.id}/move`, {
      parentId: privatePage.id,
      position: 0,
    });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      code: "PAGE_VISIBILITY_MISMATCH",
    });
  });
});

describe("project page permissions", () => {
  it("lets viewers read but not write", async () => {
    const { owner, workspace, project, as } = await setup();
    const viewer = await addWorkspaceMember(workspace.id, "viewer");
    const page = await as(owner).create({ title: "Readme" });

    const api = as(viewer);
    expect((await api.send("GET", `/project-page/${page.id}`)).status).toBe(
      200,
    );
    expect(
      (
        await api.send("POST", `/project-page/project/${project.id}`, {
          title: "Nope",
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await api.send("PUT", `/project-page/${page.id}`, {
          content: "x",
          version: 1,
        })
      ).status,
    ).toBe(403);
  });

  it("lets members delete their own pages but not others'", async () => {
    const { owner, workspace, as } = await setup();
    const member = await addWorkspaceMember(workspace.id, "member");
    const ownersPage = await as(owner).create({ title: "Owner's" });
    const membersPage = await as(member).create({ title: "Member's" });

    const api = as(member);
    expect(
      (await api.send("DELETE", `/project-page/${ownersPage.id}`)).status,
    ).toBe(403);
    expect(
      (await api.send("DELETE", `/project-page/${membersPage.id}`)).status,
    ).toBe(200);
  });

  it("keeps restricted members out of projects they can't access", async () => {
    const { owner, workspace, project, as } = await setup();
    const member = await addWorkspaceMember(workspace.id, "member");
    const { project: other } = await createProjectFixture({
      workspaceId: workspace.id,
    });
    await restrictToProjects(workspace.id, member.id, [other.id]);
    const page = await as(owner).create({ title: "Restricted" });

    const api = as(member);
    expect(
      (await api.send("GET", `/project-page/project/${project.id}`)).status,
    ).toBe(403);
    expect((await api.send("GET", `/project-page/${page.id}`)).status).toBe(
      403,
    );
  });

  it("keeps outsiders out", async () => {
    const { owner, as } = await setup();
    const page = await as(owner).create({ title: "Internal" });
    const outsider = await createWorkspaceMember({ role: "owner" });

    expect(
      (await as(outsider.user).send("GET", `/project-page/${page.id}`)).status,
    ).toBe(404);
  });

  it.each([
    [{ task: ["read"] }, 200, 403],
    [{ task: ["read", "update"] }, 200, 200],
    [{ project: ["read"] }, 403, 403],
  ] as [Record<string, string[]>, number, number][])(
    "applies API key scope %j",
    async (permissions, readStatus, writeStatus) => {
      const { owner, app, as } = await setup();
      const page = await as(owner).create({ title: "Keyed" });
      mockAnonymousSession();
      const key = `kaneo_test_${randomUUID()}`;
      await db.insert(schema.apikeyTable).values({
        referenceId: owner.id,
        userId: owner.id,
        key: createHash("sha256").update(key).digest("base64url"),
        name: "scoped test key",
        createdAt: new Date(),
        updatedAt: new Date(),
        permissions: JSON.stringify(permissions),
        enabled: true,
      });
      const headers = {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      };

      const read = await app.request(`/api/project-page/${page.id}`, {
        headers,
      });
      expect(read.status).toBe(readStatus);
      const write = await app.request(`/api/project-page/${page.id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ title: "Renamed", version: 1 }),
      });
      expect(write.status).toBe(writeStatus);
    },
  );
});
