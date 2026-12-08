import { useCallback } from "react";
import type { ProjectRoute } from "@/components/project/views/project-views";
import { routeForView } from "@/components/project/views/project-views";
import { useGoToProjectView } from "@/components/project/views/use-go-to-project-view";
import { boardSortKey } from "@/hooks/use-board-sort";
import { writeStoredState } from "@/hooks/use-stored-state";
import {
  boardFiltersKey,
  includeSubtasksKey,
} from "@/hooks/use-task-filters-with-labels-support";
import type { SortConfig } from "@/lib/sort-tasks";
import type { BoardFilters } from "@/lib/task-filters/board-filters";
import type { ProjectSavedView } from "@/types/project-saved-view";
import { savedViewState, sortScopeFor } from "./view-state";

type Controls = {
  setFilters: (filters: BoardFilters) => void;
  setIncludeSubtasks: (value: boolean | null) => void;
};

/**
 * Apply a view's filters, sort and layout. Values are written to storage
 * first, because switching layouts remounts the route that reads them.
 */
export function useApplySavedView({
  workspaceId,
  projectId,
  currentRoute,
  controls,
  onSortChange,
}: {
  workspaceId: string;
  projectId: string;
  currentRoute: ProjectRoute;
  controls: Controls;
  onSortChange?: (sort: SortConfig) => void;
}) {
  const goToView = useGoToProjectView({ workspaceId, projectId, currentRoute });
  const { setFilters, setIncludeSubtasks } = controls;

  return useCallback(
    (view: ProjectSavedView) => {
      const state = savedViewState(view);
      writeStoredState(boardFiltersKey(projectId), state.filters);
      writeStoredState(includeSubtasksKey(projectId), state.includeSubtasks);
      writeStoredState(
        boardSortKey(projectId, sortScopeFor(state.layout)),
        state.sort,
      );
      setFilters(state.filters);
      setIncludeSubtasks(state.includeSubtasks);
      if (routeForView(state.layout) === currentRoute)
        onSortChange?.(state.sort);
      goToView(state.layout);
    },
    [
      projectId,
      currentRoute,
      setFilters,
      setIncludeSubtasks,
      onSortChange,
      goToView,
    ],
  );
}
