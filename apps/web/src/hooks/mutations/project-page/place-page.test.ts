import { describe, expect, it } from "vite-plus/test";
import { placePage } from "./place-page";

const pages = [
  { id: "a", parentId: null, position: 0 },
  { id: "b", parentId: null, position: 1 },
  { id: "c", parentId: null, position: 2 },
  { id: "x", parentId: "a", position: 0 },
];

const order = (list: typeof pages, parentId: string | null) =>
  list
    .filter((page) => page.parentId === parentId)
    .sort((a, b) => a.position - b.position)
    .map((page) => page.id);

describe("placePage", () => {
  it("reorders siblings", () => {
    expect(order(placePage(pages, "c", null, 0), null)).toEqual([
      "c",
      "a",
      "b",
    ]);
  });

  it("moves a page under a new parent at the end", () => {
    const next = placePage(pages, "b", "a", Number.MAX_SAFE_INTEGER);
    expect(order(next, "a")).toEqual(["x", "b"]);
    expect(order(next, null)).toEqual(["a", "c"]);
  });
});
