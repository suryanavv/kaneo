import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import type { ProjectTaskView } from "@/components/project/toolbar/use-project-task-view";
import type { ProjectSavedView } from "@/types/project-saved-view";
import { SavedViewsMenu } from "./saved-views-menu";

const m = vi.hoisted(() => ({
  apply: vi.fn(),
  views: [] as unknown[],
  canManage: false,
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, vars?: { name?: string }) =>
      vars?.name ? `${key}:${vars.name}` : key,
  }),
  initReactI18next: { type: "3rdParty", init: () => {} },
}));
vi.mock("@/components/providers/auth-provider/hooks/use-auth", () => ({
  useAuth: () => ({ user: { id: "me" } }),
}));
vi.mock("@/hooks/use-workspace-permission", () => ({
  useWorkspacePermission: () => ({ canUpdateProjects: () => m.canManage }),
}));
vi.mock("@/hooks/queries/project-saved-view/use-project-saved-views", () => ({
  useProjectSavedViews: () => ({ data: m.views, isError: false }),
}));
vi.mock("./use-apply-saved-view", () => ({
  useApplySavedView: () => m.apply,
}));

const filters = {
  status: null,
  priority: ["high"],
  assignee: null,
  dueDate: null,
  labels: null,
  customFields: null,
};
const sort = { field: "position", direction: "asc" } as const;

function savedView(overrides: Partial<ProjectSavedView>) {
  return {
    id: "mine",
    name: "My bugs",
    shared: false,
    createdBy: "me",
    layout: "board",
    filters,
    sort,
    includeSubtasks: null,
    ...overrides,
  } as ProjectSavedView;
}

const controls = {
  storedFilters: filters,
  includeSubtasks: true,
  hasIncludeSubtasksOverride: false,
} as unknown as ProjectTaskView["filters"];

beforeEach(() => {
  m.views = [
    savedView({}),
    savedView({ id: "team", name: "Team board", shared: true, createdBy: "x" }),
  ];
  m.canManage = false;
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  localStorage.clear();
});

function renderMenu(current = controls) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SavedViewsMenu
        workspaceId="w"
        projectId="p"
        currentRoute="board"
        currentView="board"
        controls={current}
        sort={sort}
      />
    </QueryClientProvider>,
  );
}

const openMenu = () =>
  fireEvent.click(
    screen.getByRole("button", { name: /savedViews.title|My bugs|Team board/ }),
  );
const item = (name: string | RegExp) =>
  screen.queryByRole("menuitem", { name });

it("lists shared and personal views and applies the one picked", async () => {
  renderMenu();
  openMenu();
  expect(await screen.findByText("tasks:savedViews.shared")).toBeTruthy();
  expect(screen.getByText("tasks:savedViews.personal")).toBeTruthy();

  fireEvent.click(await screen.findByRole("menuitem", { name: "My bugs" }));
  expect(m.apply).toHaveBeenCalledWith(expect.objectContaining({ id: "mine" }));
  expect(localStorage.getItem("kaneo:saved-view:p")).toBe('"mine"');
});

it("marks the active view as changed and offers to update it", async () => {
  localStorage.setItem("kaneo:saved-view:p", '"mine"');
  renderMenu({
    ...controls,
    storedFilters: { ...filters, priority: ["low"] },
  } as ProjectTaskView["filters"]);

  expect(screen.getByText("tasks:savedViews.modified")).toBeTruthy();
  openMenu();
  expect(
    await screen.findByRole("menuitem", {
      name: "tasks:savedViews.update:My bugs",
    }),
  ).toBeTruthy();
});

it("shows no change marker when the active view still matches", () => {
  localStorage.setItem("kaneo:saved-view:p", '"mine"');
  renderMenu();
  expect(screen.queryByText("tasks:savedViews.modified")).toBeNull();
});

it("doesn't offer to change a shared view without project:update", async () => {
  localStorage.setItem("kaneo:saved-view:p", '"team"');
  renderMenu({
    ...controls,
    storedFilters: { ...filters, priority: ["low"] },
  } as ProjectTaskView["filters"]);
  openMenu();
  await screen.findByRole("menuitem", { name: "tasks:savedViews.saveNew" });

  expect(item(/tasks:savedViews.update/)).toBeNull();
  expect(item("tasks:savedViews.rename")).toBeNull();
  expect(item("tasks:savedViews.delete")).toBeNull();
  expect(item("tasks:savedViews.deselect")).toBeTruthy();
});

it("lets an admin share their own view", async () => {
  m.canManage = true;
  localStorage.setItem("kaneo:saved-view:p", '"mine"');
  renderMenu();
  openMenu();
  expect(
    await screen.findByRole("menuitem", { name: "tasks:savedViews.share" }),
  ).toBeTruthy();
});
