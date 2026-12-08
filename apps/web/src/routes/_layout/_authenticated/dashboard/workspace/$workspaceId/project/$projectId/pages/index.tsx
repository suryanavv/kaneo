import { createFileRoute } from "@tanstack/react-router";
import { PagesEmptyState } from "@/components/project/pages/pages-empty-state";

export const Route = createFileRoute(
  "/_layout/_authenticated/dashboard/workspace/$workspaceId/project/$projectId/pages/",
)({
  component: PagesEmptyState,
});
