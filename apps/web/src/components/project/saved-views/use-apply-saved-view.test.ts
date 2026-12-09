import { renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vite-plus/test";
import type { ProjectSavedView } from "@/types/project-saved-view";
import { useApplySavedView } from "./use-apply-saved-view";

const goToView = vi.hoisted(() => vi.fn());
vi.mock("@/components/project/views/use-go-to-project-view", () => ({
  useGoToProjectView: () => goToView,
}));

afterEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

const filters = {
  status: null,
  priority: ["high"],
  assignee: null,
  dueDate: null,
  labels: null,
  customFields: null,
};

function view(layout: string) {
  return {
    id: "v",
    layout,
    filters,
    sort: { field: "title", direction: "desc" },
    includeSubtasks: false,
  } as unknown as ProjectSavedView;
}

function setup(currentRoute: "board" | "calendar") {
  const controls = { setFilters: vi.fn(), setIncludeSubtasks: vi.fn() };
  const onSortChange = vi.fn();
  const { result } = renderHook(() =>
    useApplySavedView({
      workspaceId: "w",
      projectId: "p",
      currentRoute,
      controls,
      onSortChange: currentRoute === "board" ? onSortChange : undefined,
    }),
  );
  return { apply: result.current, controls, onSortChange };
}

const stored = (key: string) => JSON.parse(localStorage.getItem(key) ?? "null");

it("applies a view on the current route through its controls", () => {
  const { apply, controls, onSortChange } = setup("board");
  apply(view("list"));

  expect(controls.setFilters).toHaveBeenCalledWith(
    expect.objectContaining({ priority: ["high"] }),
  );
  expect(controls.setIncludeSubtasks).toHaveBeenCalledWith(false);
  expect(onSortChange).toHaveBeenCalledWith({
    field: "title",
    direction: "desc",
  });
  expect(goToView).toHaveBeenCalledWith("list");
});

it("stores the view before switching to another route", () => {
  const { apply } = setup("calendar");
  apply(view("backlog"));

  expect(stored("kaneo:board-filters:p")).toMatchObject({
    priority: ["high"],
  });
  expect(stored("kaneo:include-subtasks:p")).toBe(false);
  expect(stored("kaneo:backlog-sort:p")).toEqual({
    field: "title",
    direction: "desc",
  });
  expect(goToView).toHaveBeenCalledWith("backlog");
});
