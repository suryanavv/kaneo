import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PAGES_ROUTE } from "@/components/project/pages/page-routes";
import { cn } from "@/lib/cn";
import { ProjectScopeLink } from "./project-scope-link";
import type { ProjectView } from "./project-views";

type ProjectScopeToggleProps = {
  workspaceId: string;
  projectId: string;
  currentView: ProjectView;
  tasksView: ProjectView;
  onSelect: (view: ProjectView) => void;
  pagesActive?: boolean;
};

export function ProjectScopeToggle({
  workspaceId,
  projectId,
  currentView,
  tasksView,
  onSelect,
  pagesActive = false,
}: ProjectScopeToggleProps) {
  const { t } = useTranslation();
  const onBacklog = !pagesActive && currentView === "backlog";

  return (
    <nav
      aria-label={t("tasks:view.heading")}
      className="flex h-7 shrink-0 items-center gap-0.5 rounded-lg border border-border/80 bg-background p-0.5 dark:bg-input/32"
    >
      <ProjectScopeLink
        view={tasksView}
        currentView={currentView}
        workspaceId={workspaceId}
        projectId={projectId}
        active={!pagesActive && !onBacklog}
        onSelect={onSelect}
      >
        {t("tasks:title")}
      </ProjectScopeLink>
      <ProjectScopeLink
        view="backlog"
        currentView={currentView}
        workspaceId={workspaceId}
        projectId={projectId}
        active={onBacklog}
        onSelect={onSelect}
      >
        {t("tasks:view.backlog")}
      </ProjectScopeLink>
      <Link
        to={PAGES_ROUTE}
        params={{ workspaceId, projectId }}
        aria-current={pagesActive ? "page" : undefined}
        className={cn(
          "inline-flex h-6 items-center rounded-[calc(var(--radius-lg)-3px)] px-2.5 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
          pagesActive
            ? "bg-accent text-foreground shadow-xs/5"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        {t("tasks:pages.title")}
      </Link>
    </nav>
  );
}
