import { nullableResponseTimestamp, responseTimestamp, z } from "../openapi";

const pageFields = {
  id: z.string(),
  projectId: z.string(),
  parentId: z.string().nullable(),
  title: z.string(),
  icon: z.string().nullable(),
  position: z.number(),
  visibility: z.enum(["project", "private"]),
  lockedAt: nullableResponseTimestamp,
  createdBy: z.string().nullable(),
  updatedBy: z.string().nullable(),
  version: z.number(),
  createdAt: responseTimestamp,
  updatedAt: responseTimestamp,
};

export const pageSummarySchema = z
  .object(pageFields)
  .openapi("ProjectPageSummary");

export const pageListSchema = z.array(pageSummarySchema);

export const pageSchema = z
  .object({ ...pageFields, content: z.string() })
  .openapi("ProjectPage");

export const pageImageUploadSchema = z
  .object({
    key: z.string(),
    uploadUrl: z.string(),
    headers: z.record(z.string(), z.string()),
  })
  .openapi("ProjectPageImageUpload");

export const pageAssetSchema = z
  .object({ id: z.string(), url: z.string() })
  .openapi("ProjectPageAsset");
