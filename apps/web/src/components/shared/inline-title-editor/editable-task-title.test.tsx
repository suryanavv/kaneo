import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import { useTaskRenameStore } from "@/store/task-rename";
import type Task from "@/types/task";
import { EditableTaskTitle } from "./editable-task-title";

const m = vi.hoisted(() => ({ mutate: vi.fn(), canEdit: true }));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
  initReactI18next: { type: "3rdParty", init: () => {} },
}));
vi.mock("@/hooks/use-workspace-permission", () => ({
  useWorkspacePermission: () => ({ canUpdateTasks: () => m.canEdit }),
}));
vi.mock("@/hooks/mutations/task/use-update-task-title", () => ({
  useUpdateTaskTitle: () => ({ mutate: m.mutate }),
}));

const task = { id: "t1", projectId: "p", title: "Old title" } as Task;

beforeEach(() => {
  m.canEdit = true;
  useTaskRenameStore.setState({ renamingTaskId: null });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const startEditing = () => {
  render(<EditableTaskTitle task={task} />);
  fireEvent.doubleClick(screen.getByText("Old title"));
  return screen.getByRole("textbox") as HTMLInputElement;
};

it("saves a new title on Enter", () => {
  const input = startEditing();
  fireEvent.change(input, { target: { value: "  New title " } });
  fireEvent.keyDown(input, { key: "Enter" });

  expect(m.mutate).toHaveBeenCalledWith(
    expect.objectContaining({ id: "t1", title: "New title" }),
    expect.anything(),
  );
  expect(useTaskRenameStore.getState().renamingTaskId).toBeNull();
});

it("discards the edit on Escape", () => {
  const input = startEditing();
  fireEvent.change(input, { target: { value: "Changed" } });
  fireEvent.keyDown(input, { key: "Escape" });
  fireEvent.blur(input);

  expect(m.mutate).not.toHaveBeenCalled();
  expect(screen.getByText("Old title")).toBeTruthy();
});

it("ignores empty or unchanged titles", () => {
  const input = startEditing();
  fireEvent.change(input, { target: { value: "   " } });
  fireEvent.blur(input);
  expect(m.mutate).not.toHaveBeenCalled();

  fireEvent.doubleClick(screen.getByText("Old title"));
  fireEvent.blur(screen.getByRole("textbox"));
  expect(m.mutate).not.toHaveBeenCalled();
});

it("stays read-only without permission to edit", () => {
  m.canEdit = false;
  render(<EditableTaskTitle task={task} />);
  fireEvent.doubleClick(screen.getByText("Old title"));
  expect(screen.queryByRole("textbox")).toBeNull();
});
