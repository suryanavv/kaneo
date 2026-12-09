import { z } from "../openapi";

export const PAGE_CONTENT_MAX_CHARACTERS = 1_000_000;
export const PAGE_TITLE_MAX_CHARACTERS = 500;
export const PAGE_MAX_DEPTH = 10;

export const projectIdParam = z.object({ projectId: z.string() });

export const pageParam = z.object({ id: z.string() });

const title = z.string().max(PAGE_TITLE_MAX_CHARACTERS);
const icon = z
  .string()
  .max(32)
  .nullable()
  .openapi({ description: "An emoji shown next to the title." });
const content = z.string().max(PAGE_CONTENT_MAX_CHARACTERS).openapi({
  description: "Markdown body of the page.",
});

export const pageVisibility = z.enum(["project", "private"]).openapi({
  description:
    "`project` pages are visible to everyone with access to the project. `private` pages are visible only to their creator. Sub-pages always share their parent's visibility.",
});

export const createPageBody = z.object({
  title: title.optional(),
  icon: icon.optional(),
  content: content.optional(),
  parentId: z.string().nullable().optional().openapi({
    description: "Nest the page under another page in the same project.",
  }),
  visibility: pageVisibility.optional().openapi({
    description:
      "Only used for top-level pages; a sub-page takes its parent's visibility.",
  }),
});

export const updatePageBody = z.object({
  title: title.optional(),
  icon: icon.optional(),
  content: content.optional(),
  version: z.number().int().openapi({
    description:
      "The version the edit is based on. A stale version is refused with 409 so concurrent edits are not overwritten.",
  }),
});

export const movePageBody = z.object({
  parentId: z.string().nullable().openapi({
    description: "New parent page, or null for the top level.",
  }),
  position: z.number().int().min(0).openapi({
    description: "Index among the new siblings.",
  }),
});

export const pageVisibilityBody = z.object({ visibility: pageVisibility });

export const pageLockBody = z.object({ locked: z.boolean() });

export const pageImageUploadBody = z.object({
  filename: z.string(),
  contentType: z.string(),
  size: z.number(),
});

export const finalizePageImageUploadBody = pageImageUploadBody.extend({
  key: z
    .string()
    .openapi({ description: "The key returned when the URL was issued." }),
});
