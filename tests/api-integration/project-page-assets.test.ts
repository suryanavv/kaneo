import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import db, { schema } from "../../apps/api/src/database";
import { createApp } from "../../apps/api/src/index";
import { mockAnonymousSession, mockAuthenticatedSession } from "./helpers/auth";
import { resetTestDatabase } from "./helpers/database";
import {
  createProjectFixture,
  createWorkspaceMember,
} from "./helpers/fixtures";
import { addWorkspaceMember } from "./helpers/project-access/add-workspace-member";

vi.mock("../../apps/api/src/storage/s3", async (original) => ({
  ...(await original<object>()),
  getPrivateObject: vi.fn(async () => ({
    body: new Uint8Array([1, 2, 3]),
    contentType: "image/png",
    contentLength: 3,
  })),
}));

beforeEach(resetTestDatabase);

async function pageAsset(visibility: "project" | "private") {
  const { user: owner, workspace } = await createWorkspaceMember({
    role: "owner",
  });
  const member = await addWorkspaceMember(workspace.id, "member");
  const { project } = await createProjectFixture({ workspaceId: workspace.id });
  await db
    .update(schema.projectTable)
    .set({ isPublic: true })
    .where(eq(schema.projectTable.id, project.id));
  const [page] = await db
    .insert(schema.projectPageTable)
    .values({
      projectId: project.id,
      title: "Page",
      visibility,
      createdBy: owner.id,
    })
    .returning();
  const [asset] = await db
    .insert(schema.assetTable)
    .values({
      workspaceId: workspace.id,
      projectId: project.id,
      pageId: page?.id,
      objectKey: randomUUID(),
      filename: "diagram.png",
      mimeType: "image/png",
      size: 3,
      surface: "page",
      createdBy: owner.id,
    })
    .returning();
  const { app } = createApp();
  const read = (user: typeof owner) => {
    mockAuthenticatedSession(user);
    return app.request(`/api/asset/${asset?.id}`);
  };
  return { owner, member, read, app, assetId: asset?.id };
}

describe("project page assets", () => {
  it("serves shared page images to project members", async () => {
    const { member, read } = await pageAsset("project");
    expect((await read(member)).status).toBe(200);
  });

  it("serves private page images only to the page's creator", async () => {
    const { owner, member, read } = await pageAsset("private");
    expect((await read(owner)).status).toBe(200);
    expect((await read(member)).status).toBe(404);
  });

  it("never serves page images publicly, even in public projects", async () => {
    const { app, assetId } = await pageAsset("project");
    mockAnonymousSession();
    const response = await app.request(`/api/asset/${assetId}`);
    expect([401, 403, 404]).toContain(response.status);
  });
});
