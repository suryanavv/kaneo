import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import { InlineTaskCreate } from "./inline-task-create";

const m = vi.hoisted(() => ({
  create: vi.fn(),
  canCreate: true,
  modal: {} as { open?: boolean; initialTitle?: string; status?: string },
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
  initReactI18next: { type: "3rdParty", init: () => {} },
}));
vi.mock("@/hooks/use-workspace-permission", () => ({
  useWorkspacePermission: () => ({ canCreateTasks: () => m.canCreate }),
}));
vi.mock("./use-inline-task-create", () => ({
  useInlineTaskCreate: () => m.create,
}));
vi.mock("@/components/shared/modals/create-task-modal", () => ({
  default: (props: typeof m.modal) => {
    m.modal = props;
    return null;
  },
}));

beforeEach(() => {
  m.canCreate = true;
  m.create.mockResolvedValue(undefined);
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function Harness() {
  const [open, setOpen] = useState(false);
  return (
    <InlineTaskCreate
      projectId="p"
      status="to-do"
      open={open}
      onOpenChange={setOpen}
      variant="row"
    />
  );
}

const input = () => screen.getByRole("textbox") as HTMLInputElement;
const openInput = () =>
  fireEvent.click(screen.getByRole("button", { name: /newTask/ }));

it("creates on Enter and stays open for the next task", () => {
  render(<Harness />);
  openInput();
  fireEvent.change(input(), { target: { value: "First" } });
  fireEvent.keyDown(input(), { key: "Enter" });

  expect(m.create).toHaveBeenCalledWith("First");
  expect(input().value).toBe("");
});

it("cancels on Escape without creating", () => {
  render(<Harness />);
  openInput();
  fireEvent.change(input(), { target: { value: "Draft" } });
  fireEvent.keyDown(input(), { key: "Escape" });

  expect(screen.queryByRole("textbox")).toBeNull();
  expect(m.create).not.toHaveBeenCalled();
});

it("creates the typed task when focus leaves the input", () => {
  render(<Harness />);
  openInput();
  fireEvent.change(input(), { target: { value: "On blur" } });
  fireEvent.blur(input());

  expect(m.create).toHaveBeenCalledWith("On blur");
  expect(screen.queryByRole("textbox")).toBeNull();
});

it("opens the full form with the title on Shift+Enter", () => {
  render(<Harness />);
  openInput();
  fireEvent.change(input(), { target: { value: "Needs detail" } });
  fireEvent.keyDown(input(), { key: "Enter", shiftKey: true });

  expect(m.create).not.toHaveBeenCalled();
  expect(m.modal).toMatchObject({
    open: true,
    initialTitle: "Needs detail",
    status: "to-do",
  });
});

it("is hidden from people who can't create tasks", () => {
  m.canCreate = false;
  render(<Harness />);
  expect(screen.queryByRole("button")).toBeNull();
});
