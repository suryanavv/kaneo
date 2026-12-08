import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import { HttpError } from "@/lib/http-error";
import { usePageAutosave } from "./use-page-autosave";

const save = vi.hoisted(() => vi.fn());
vi.mock("@/hooks/mutations/project-page/use-update-project-page", () => ({
  useUpdateProjectPage: () => ({ mutateAsync: save }),
}));

beforeEach(() => {
  vi.useFakeTimers();
  save.mockReset();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const setup = () => renderHook(() => usePageAutosave("p", "pg", 3));

it("debounces edits into one save based on the loaded version", async () => {
  save.mockResolvedValue({ version: 4 });
  const { result } = setup();

  act(() => result.current.schedule({ title: "A" }));
  act(() => result.current.schedule({ content: "B" }));
  expect(result.current.status).toBe("pending");

  await act(() => vi.advanceTimersByTimeAsync(700));
  expect(save).toHaveBeenCalledTimes(1);
  expect(save).toHaveBeenCalledWith({
    id: "pg",
    title: "A",
    content: "B",
    version: 3,
  });
  expect(result.current.status).toBe("saved");

  act(() => result.current.schedule({ title: "C" }));
  await act(() => vi.advanceTimersByTimeAsync(700));
  expect(save).toHaveBeenLastCalledWith({ id: "pg", title: "C", version: 4 });
});

it("stops saving on a conflict and keeps the draft until the user decides", async () => {
  save.mockRejectedValueOnce(
    new HttpError(409, "changed", { code: "PAGE_VERSION_CONFLICT" }),
  );
  const { result } = setup();

  act(() => result.current.schedule({ content: "mine" }));
  await act(() => vi.advanceTimersByTimeAsync(700));
  expect(result.current.status).toBe("conflict");
  expect(result.current.hasUnsaved()).toBe(true);

  act(() => result.current.schedule({ content: "more" }));
  await act(() => vi.advanceTimersByTimeAsync(700));
  expect(save).toHaveBeenCalledTimes(1);

  save.mockResolvedValueOnce({ version: 6 });
  await act(async () => result.current.overwrite(5, { title: "T" }));
  expect(save).toHaveBeenLastCalledWith({
    id: "pg",
    content: "more",
    title: "T",
    version: 5,
  });
  expect(result.current.status).toBe("saved");
});

it("reports a locked page and drops edits when discarded", async () => {
  save.mockRejectedValueOnce(
    new HttpError(409, "locked", { code: "PAGE_LOCKED" }),
  );
  const { result } = setup();

  act(() => result.current.schedule({ content: "x" }));
  await act(() => vi.advanceTimersByTimeAsync(700));
  expect(result.current.status).toBe("locked");

  act(() => result.current.discard(9));
  expect(result.current.status).toBe("saved");
  expect(result.current.hasUnsaved()).toBe(false);
});

it("marks other failures as retryable without losing edits", async () => {
  save.mockRejectedValueOnce(new Error("offline"));
  const { result } = setup();

  act(() => result.current.schedule({ content: "x" }));
  await act(() => vi.advanceTimersByTimeAsync(700));
  expect(result.current.status).toBe("failed");

  save.mockResolvedValueOnce({ version: 4 });
  await act(() => result.current.retry());
  expect(save).toHaveBeenLastCalledWith({ id: "pg", content: "x", version: 3 });
  expect(result.current.status).toBe("saved");
});
