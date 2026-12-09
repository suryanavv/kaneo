import type { ProjectView } from "@/components/project/views/project-views";
import { parseTaskLayout } from "@/components/project/views/project-views";
import { normalizeSort, type SortScope } from "@/hooks/use-board-sort";
import { normalizeFilters } from "@/hooks/use-task-filters-with-labels-support";
import type { SortConfig } from "@/lib/sort-tasks";
import type { BoardFilters } from "@/lib/task-filters/board-filters";
import type { ProjectSavedView } from "@/types/project-saved-view";

/** What a saved view captures: the layout and how its tasks are narrowed. */
export type ViewState = {
  layout: ProjectView;
  filters: BoardFilters;
  /** Missing on layouts that don't sort, such as the calendar. */
  sort?: SortConfig;
  includeSubtasks: boolean | null;
};

export function savedViewLayout(layout: string): ProjectView {
  return layout === "backlog"
    ? "backlog"
    : (parseTaskLayout(layout) ?? "board");
}

export function sortScopeFor(layout: ProjectView): SortScope {
  return layout === "backlog" ? "backlog" : "board";
}

/** The parts of a saved view the app can apply, cleaned of unknown values. */
export function savedViewState(view: ProjectSavedView): Required<ViewState> {
  return {
    layout: savedViewLayout(view.layout),
    filters: normalizeFilters(view.filters),
    sort: normalizeSort(view.sort),
    includeSubtasks: view.includeSubtasks,
  };
}

// Selection order doesn't matter, so compare sorted values.
function canonicalFilters(filters: BoardFilters) {
  const normalized = normalizeFilters(filters);
  return JSON.stringify(
    Object.entries(normalized)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => {
        if (Array.isArray(value)) return [key, [...value].sort()];
        if (value && typeof value === "object")
          return [
            key,
            Object.entries(value)
              .map(([field, values]) => [field, [...values].sort()])
              .sort(([a], [b]) => String(a).localeCompare(String(b))),
          ];
        return [key, value];
      }),
  );
}

export function matchesSavedView(view: ProjectSavedView, current: ViewState) {
  const saved = savedViewState(view);
  return (
    saved.layout === current.layout &&
    saved.includeSubtasks === current.includeSubtasks &&
    canonicalFilters(saved.filters) === canonicalFilters(current.filters) &&
    (!current.sort ||
      (saved.sort.field === current.sort.field &&
        saved.sort.direction === current.sort.direction))
  );
}
