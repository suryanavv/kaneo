import { z } from "../openapi";

export const SAVED_VIEW_NAME_MAX_CHARACTERS = 80;
export const SAVED_VIEWS_PER_OWNER_MAX = 100;

export const projectIdParam = z.object({ projectId: z.string() });
export const savedViewParam = z.object({ id: z.string() });

const id = z.string().max(200);
const values = z.array(id).max(200).nullable();

export const savedViewFilters = z
  .object({
    status: values,
    priority: values,
    assignee: values,
    dueDate: values,
    startDate: values.optional(),
    labels: values,
    customFields: z
      .record(id, z.array(id).max(200))
      .refine((fields) => Object.keys(fields).length <= 50, {
        message: "Too many custom field filters",
      })
      .nullable(),
    negated: values.optional(),
  })
  .openapi("ProjectSavedViewFilters", {
    description:
      "Task filters, in the same shape the web app uses. Each key holds the selected values, or `null` when that filter is off.",
  });

export const savedViewSort = z
  .object({
    field: z.enum([
      "position",
      "createdAt",
      "priority",
      "dueDate",
      "title",
      "number",
    ]),
    direction: z.enum(["asc", "desc"]),
  })
  .openapi("ProjectSavedViewSort");

export const savedViewLayout = z
  .string()
  .regex(/^(board|list|table|backlog|calendar|plugin:[^:\s]+:[^\s]+)$/)
  .max(200)
  .openapi({
    description:
      "`board`, `list`, `table`, `backlog`, `calendar`, or a plugin view as `plugin:{pluginId}:{viewId}`.",
    example: "list",
  });

const name = z.string().trim().min(1).max(SAVED_VIEW_NAME_MAX_CHARACTERS);

export const createSavedViewBody = z.object({
  name,
  shared: z.boolean().default(false).openapi({
    description:
      "Shared views are visible to everyone in the project and need `project:update` to create or change. Personal views are visible only to you.",
  }),
  layout: savedViewLayout,
  filters: savedViewFilters,
  sort: savedViewSort,
  includeSubtasks: z.boolean().nullable().default(null).openapi({
    description: "Show sub-tasks. `null` follows the project's default.",
  }),
});

export const updateSavedViewBody = z.object({
  name: name.optional(),
  shared: z.boolean().optional().openapi({
    description:
      "Share or unshare the view. Only its creator can do this, and it needs `project:update`.",
  }),
  layout: savedViewLayout.optional(),
  filters: savedViewFilters.optional(),
  sort: savedViewSort.optional(),
  includeSubtasks: z.boolean().nullable().optional(),
});

export type SavedViewFilters = z.infer<typeof savedViewFilters>;
export type SavedViewSort = z.infer<typeof savedViewSort>;
