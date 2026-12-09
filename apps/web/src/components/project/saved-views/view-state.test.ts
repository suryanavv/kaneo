import { expect, it } from "vite-plus/test";
import type { ProjectSavedView } from "@/types/project-saved-view";
import { matchesSavedView, savedViewState, type ViewState } from "./view-state";

const filters = {
  status: null,
  priority: ["high", "urgent"],
  assignee: null,
  dueDate: null,
  labels: null,
  customFields: { size: ["s", "m"] },
};

const view = {
  id: "v",
  layout: "list",
  filters,
  sort: { field: "dueDate", direction: "asc" },
  includeSubtasks: false,
} as unknown as ProjectSavedView;

const current: ViewState = {
  layout: "list",
  filters: {
    ...filters,
    priority: ["urgent", "high"],
    customFields: { size: ["m", "s"] },
  },
  sort: { field: "dueDate", direction: "asc" },
  includeSubtasks: false,
};

it("matches regardless of the order values were picked in", () => {
  expect(matchesSavedView(view, current)).toBe(true);
});

it("reports a change in layout, filters, sort or sub-tasks", () => {
  expect(matchesSavedView(view, { ...current, layout: "board" })).toBe(false);
  expect(
    matchesSavedView(view, {
      ...current,
      filters: { ...current.filters, priority: ["high"] },
    }),
  ).toBe(false);
  expect(
    matchesSavedView(view, {
      ...current,
      sort: { field: "dueDate", direction: "desc" },
    }),
  ).toBe(false);
  expect(matchesSavedView(view, { ...current, includeSubtasks: null })).toBe(
    false,
  );
});

it("ignores sort on layouts that don't sort", () => {
  const calendar = { ...view, layout: "calendar" } as ProjectSavedView;
  expect(
    matchesSavedView(calendar, {
      ...current,
      layout: "calendar",
      sort: undefined,
    }),
  ).toBe(true);
});

it("falls back safely for layouts and sorts it doesn't know", () => {
  const odd = {
    ...view,
    layout: "spreadsheet",
    sort: { field: "secret", direction: "up" },
    filters: { ...filters, priority: "high" },
  } as unknown as ProjectSavedView;
  expect(savedViewState(odd)).toMatchObject({
    layout: "board",
    sort: { field: "position", direction: "asc" },
    filters: { priority: null },
  });
});
