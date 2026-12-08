import { cleanup, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vite-plus/test";
import { ProjectScopeToggle } from "./project-scope-toggle";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    to,
    ...props
  }: { children: ReactNode; to: string } & Record<string, unknown>) => (
    <a href={to} aria-current={props["aria-current"] as "page" | undefined}>
      {children}
    </a>
  ),
}));
vi.mock("./project-scope-link", () => ({
  ProjectScopeLink: ({
    children,
    active,
  }: {
    children: ReactNode;
    active: boolean;
  }) => (
    <a href="#tasks" aria-current={active ? "page" : undefined}>
      {children}
    </a>
  ),
}));

afterEach(cleanup);

function renderToggle(pagesActive: boolean, currentView = "board") {
  render(
    <ProjectScopeToggle
      workspaceId="w"
      projectId="p"
      currentView={currentView as "board"}
      tasksView="board"
      onSelect={() => {}}
      pagesActive={pagesActive}
    />,
  );
}

const current = () =>
  document.querySelector('[aria-current="page"]')?.textContent;

it("marks Pages as current on the pages route", () => {
  renderToggle(true, "backlog");
  expect(current()).toBe("tasks:pages.title");
});

it("marks Backlog as current only outside pages", () => {
  renderToggle(false, "backlog");
  expect(current()).toBe("tasks:view.backlog");
});

it("marks Tasks as current on a task view", () => {
  renderToggle(false);
  expect(current()).toBe("tasks:title");
});
