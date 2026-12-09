import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, it, vi } from "vite-plus/test";
import type { ProjectWithTasks } from "@/types/project";
import type Task from "@/types/task";
import { useUpdateTaskTitle } from "./use-update-task-title";

const m = vi.hoisted(() => ({ update: vi.fn() }));
vi.mock("@/fetchers/task/update-task-title", () => ({ default: m.update }));

const task = {
  id: "t1",
  projectId: "p",
  status: "to-do",
  title: "Old",
  position: 1,
} as Task;

function setup() {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  client.setQueryData<ProjectWithTasks>(["tasks", "p"], {
    id: "p",
    columns: [{ id: "to-do", slug: "to-do", tasks: [task] }],
    plannedTasks: [],
    archivedTasks: [],
  } as unknown as ProjectWithTasks);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useUpdateTaskTitle(), { wrapper });
  const title = () =>
    client.getQueryData<ProjectWithTasks>(["tasks", "p"])?.columns[0].tasks[0]
      .title;
  return { result, title };
}

it("shows the new title right away and restores it if saving fails", async () => {
  let fail: (error: Error) => void = () => {};
  m.update.mockReturnValue(
    new Promise((_resolve, reject) => {
      fail = reject;
    }),
  );
  const { result, title } = setup();

  act(() => {
    result.current.mutate({ ...task, title: "New" });
  });
  await vi.waitFor(() => expect(title()).toBe("New"));

  await act(async () => {
    fail(new Error("offline"));
  });
  await vi.waitFor(() => expect(title()).toBe("Old"));
});
