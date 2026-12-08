import { and, eq, inArray } from "drizzle-orm";
import db from "../database";
import { assetTable } from "../database/schema";
import { deleteS3Keys, extractAssetIds } from "./cleanup-assets";

/** Deletes images that a page edit removed. Page assets belong to one page. */
export async function deleteOrphanedPageAssets(
  oldContent: string,
  newContent: string,
  pageId: string,
): Promise<void> {
  const kept = extractAssetIds(newContent);
  const removedIds = [...extractAssetIds(oldContent)].filter(
    (id) => !kept.has(id),
  );
  if (removedIds.length === 0) return;

  const assets = await db
    .select({ id: assetTable.id, objectKey: assetTable.objectKey })
    .from(assetTable)
    .where(
      and(inArray(assetTable.id, removedIds), eq(assetTable.pageId, pageId)),
    );
  if (assets.length === 0) return;

  const results = await deleteS3Keys(assets.map((asset) => asset.objectKey));
  const deletedIds = assets
    .filter((_, index) => results[index]?.status === "fulfilled")
    .map((asset) => asset.id);
  if (deletedIds.length === 0) return;
  await db.delete(assetTable).where(inArray(assetTable.id, deletedIds));
}
