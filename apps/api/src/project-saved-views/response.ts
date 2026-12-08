import { responseTimestamp, z } from "../openapi";
import { savedViewFilters, savedViewSort } from "./schema";

export const savedViewSchema = z
  .object({
    id: z.string(),
    projectId: z.string(),
    createdBy: z.string().nullable(),
    shared: z.boolean(),
    name: z.string(),
    layout: z.string(),
    filters: savedViewFilters,
    sort: savedViewSort,
    includeSubtasks: z.boolean().nullable(),
    createdAt: responseTimestamp,
    updatedAt: responseTimestamp,
  })
  .openapi("ProjectSavedView");

export const savedViewListSchema = z.array(savedViewSchema);
