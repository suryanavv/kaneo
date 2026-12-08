import { describe, expect, it } from "vite-plus/test";
import { buildPageTree, descendantIds, pageAncestors } from "./build-page-tree";

const pages = [
  { id: "b", parentId: null, position: 1 },
  { id: "a", parentId: null, position: 0 },
  { id: "a2", parentId: "a", position: 1 },
  { id: "a1", parentId: "a", position: 0 },
  { id: "a1x", parentId: "a1", position: 0 },
  { id: "orphan", parentId: "hidden", position: 0 },
];

describe("buildPageTree", () => {
  it("nests and orders pages", () => {
    const tree = buildPageTree(pages);
    expect(tree.map((node) => node.id)).toEqual(["a", "orphan", "b"]);
    expect(tree[0]?.children.map((node) => node.id)).toEqual(["a1", "a2"]);
    expect(tree[0]?.children[0]?.children.map((node) => node.id)).toEqual([
      "a1x",
    ]);
  });
});

describe("descendantIds", () => {
  it("collects the page and everything under it", () => {
    expect([...descendantIds(pages, "a")].sort()).toEqual([
      "a",
      "a1",
      "a1x",
      "a2",
    ]);
  });
});

describe("pageAncestors", () => {
  it("lists ancestors from the top level down", () => {
    expect(pageAncestors(pages, "a1x").map((page) => page.id)).toEqual([
      "a",
      "a1",
    ]);
    expect(pageAncestors(pages, "a")).toEqual([]);
  });
});
