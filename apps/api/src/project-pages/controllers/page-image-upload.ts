import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../../database";
import {
  assetTable,
  projectPageTable,
  projectTable,
} from "../../database/schema";
import { withVerifiedStorageObject } from "../../storage/cleanup-queue";
import {
  assertTaskImageKeyMatchesContext,
  createTaskImageUploadUrl,
  InvalidUploadedAssetError,
  isImageContentType,
  validateTaskAssetUploadInput,
  verifyTaskAssetUpload,
} from "../../storage/s3";
import type { ProjectPage } from "../load-visible-page";

type UploadInput = { filename: string; contentType: string; size: number };

async function pageUploadContext(page: ProjectPage) {
  const [project] = await db
    .select({ workspaceId: projectTable.workspaceId })
    .from(projectTable)
    .where(eq(projectTable.id, page.projectId))
    .limit(1);
  if (!project) throw new HTTPException(404, { message: "Page not found" });
  return {
    workspaceId: project.workspaceId,
    projectId: page.projectId,
    pageId: page.id,
    surface: "page" as const,
  };
}

function validateInput(input: UploadInput) {
  try {
    validateTaskAssetUploadInput(input.contentType, input.size);
  } catch (error) {
    throw new HTTPException(400, {
      message:
        error instanceof Error ? error.message : "Invalid image upload request",
    });
  }
}

export async function createPageImageUpload(
  page: ProjectPage,
  input: UploadInput,
) {
  validateInput(input);
  const context = await pageUploadContext(page);
  try {
    return await createTaskImageUploadUrl({ ...context, ...input });
  } catch (error) {
    throw new HTTPException(503, {
      message:
        error instanceof Error
          ? error.message
          : "Image uploads are not configured",
    });
  }
}

export async function finalizePageImageUpload(
  page: ProjectPage,
  userId: string,
  input: UploadInput & { key: string },
) {
  validateInput(input);
  const context = await pageUploadContext(page);
  const key = input.key.trim();
  if (!assertTaskImageKeyMatchesContext(key, context)) {
    throw new HTTPException(400, {
      message: "Image upload key does not match the page.",
    });
  }

  const asset = await withVerifiedStorageObject(
    key,
    async () => {
      try {
        return await verifyTaskAssetUpload(key, {
          size: input.size,
          contentType: input.contentType,
        });
      } catch (error) {
        const invalid = error instanceof InvalidUploadedAssetError;
        throw new HTTPException(invalid ? 400 : 503, {
          message: invalid
            ? (error as Error).message
            : "Unable to verify uploaded object.",
        });
      }
    },
    async (tx, uploaded) => {
      // The page may have been deleted while the upload was verified.
      const [current] = await tx
        .select({ id: projectPageTable.id })
        .from(projectPageTable)
        .where(eq(projectPageTable.id, page.id))
        .for("share");
      if (!current) throw new HTTPException(404, { message: "Page not found" });
      const values = {
        workspaceId: context.workspaceId,
        projectId: context.projectId,
        pageId: page.id,
        filename: input.filename,
        mimeType: uploaded.contentType,
        size: uploaded.size,
        kind: isImageContentType(uploaded.contentType) ? "image" : "attachment",
        surface: "page",
        createdBy: userId,
      };
      const [saved] = await tx
        .insert(assetTable)
        .values({ ...values, objectKey: key })
        .onConflictDoUpdate({ target: assetTable.objectKey, set: values })
        .returning({ id: assetTable.id });
      return saved;
    },
  );

  if (!asset) throw new HTTPException(500, { message: "Failed to save asset" });
  return asset;
}
