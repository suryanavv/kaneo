import { expect, it } from "vite-plus/test";
import { buildInlineTaskPayload } from "./build-inline-task-payload";

it("builds a create body from a trimmed title", () => {
  expect(buildInlineTaskPayload("p", "to-do", "  Fix login  ")).toEqual({
    projectId: "p",
    status: "to-do",
    title: "Fix login",
    description: "",
    priority: "no-priority",
  });
});

it("returns nothing for a blank title", () => {
  expect(buildInlineTaskPayload("p", "to-do", "   ")).toBeNull();
});
