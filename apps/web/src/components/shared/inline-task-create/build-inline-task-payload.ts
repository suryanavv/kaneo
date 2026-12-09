import type { CreateTaskRequest } from "@/fetchers/task/create-task";

/** The smallest valid create body: everything else keeps its default. */
export function buildInlineTaskPayload(
  projectId: string,
  status: string,
  title: string,
): CreateTaskRequest | null {
  const trimmed = title.trim();
  if (!trimmed) return null;
  return {
    projectId,
    status,
    title: trimmed,
    description: "",
    priority: "no-priority",
  };
}
