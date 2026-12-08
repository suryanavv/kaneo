import { eq, inArray } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../../database";
import { assetTable, projectPageTable } from "../../database/schema";
import { queueStorageCleanup } from "../../storage/cleanup-queue";
import type { ProjectPage } from "../load-visible-page";
import { pageSubtree } from "../page-tree";
import { publishPageUpdate } from "../publish-page-event";

/** Deletes the page with every page nested under it. */
async function deletePage(page: ProjectPage) {
  await db.transaction(async (tx) => {
    // Lock the page so an image upload can't finalize between collecting keys
    // and the cascade.
    const [locked] = await tx
      .select({ id: projectPageTable.id })
      .from(projectPageTable)
      .where(eq(projectPageTable.id, page.id))
      .for("update");
    if (!locked) throw new HTTPException(404, { message: "Page not found" });

    const ids = (await pageSubtree(tx, page.id)).map((row) => row.id);
    const assets = await tx
      .select({ objectKey: assetTable.objectKey })
      .from(assetTable)
      .where(inArray(assetTable.pageId, ids));
    await queueStorageCleanup(
      tx,
      assets.map((asset) => asset.objectKey),
    );
    await tx.delete(projectPageTable).where(eq(projectPageTable.id, page.id));
  });

  if (page.visibility === "project")
    await publishPageUpdate(page.projectId, page.id);
  return page;
}

export default deletePage;
