import { createFileRoute } from "@tanstack/react-router";
import { PageView } from "@/components/project/pages/page-view";

export const Route = createFileRoute(
  "/_layout/_authenticated/dashboard/workspace/$workspaceId/project/$projectId/pages/$pageId",
)({
  component: PageRoute,
});

function PageRoute() {
  const { projectId, pageId } = Route.useParams();
  return <PageView projectId={projectId} pageId={pageId} />;
}
