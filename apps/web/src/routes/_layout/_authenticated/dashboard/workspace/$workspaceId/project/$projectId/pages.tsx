import { createFileRoute, Outlet, useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import ProjectLayout from "@/components/common/project-layout";
import PageTitle from "@/components/page-title";
import { PageTree } from "@/components/project/pages/page-tree";
import useGetProject from "@/hooks/queries/project/use-get-project";
import { cn } from "@/lib/cn";

export const Route = createFileRoute(
  "/_layout/_authenticated/dashboard/workspace/$workspaceId/project/$projectId/pages",
)({
  component: PagesLayout,
});

function PagesLayout() {
  const { t } = useTranslation();
  const { workspaceId, projectId } = Route.useParams();
  const { pageId } = useParams({ strict: false });
  const { data: project } = useGetProject({ id: projectId, workspaceId });

  return (
    <ProjectLayout projectId={projectId} workspaceId={workspaceId} pagesActive>
      <PageTitle
        title={
          project
            ? t("tasks:pages.pageTitle", { name: project.name })
            : undefined
        }
      />
      <div className="flex h-full min-h-0">
        <aside
          className={cn(
            "shrink-0 border-border/80 md:w-64 md:border-r",
            pageId ? "hidden md:block" : "w-full",
          )}
        >
          <PageTree
            workspaceId={workspaceId}
            projectId={projectId}
            activePageId={pageId}
          />
        </aside>
        <div
          className={cn(
            "min-w-0 flex-1 overflow-y-auto",
            !pageId && "hidden md:block",
          )}
        >
          <Outlet />
        </div>
      </div>
    </ProjectLayout>
  );
}
