import { Link } from "@tanstack/react-router";
import { ChevronRight, FileText, Lock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { DragHandle } from "@/components/project/sortable/drag-handle";
import { useSortableRow } from "@/components/project/sortable/use-sortable-row";
import { cn } from "@/lib/cn";
import type { ProjectPageSummary } from "@/types/project-page";
import type { PageNode } from "./build-page-tree";
import { PageActionsMenu } from "./page-actions-menu";
import { PAGE_ROUTE } from "./page-routes";
import { pageTitleText } from "./page-title-text";
import { PageTreeLevel } from "./page-tree-level";
import type { PageTreeContext } from "./page-tree-context";

type PageTreeItemProps = {
  node: PageNode<ProjectPageSummary>;
  depth: number;
  context: PageTreeContext;
};

export function PageTreeItem({ node, depth, context }: PageTreeItemProps) {
  const { t } = useTranslation();
  const { rowRef, rowStyle, isDragging, handleProps } = useSortableRow(
    node.id,
    !context.canEdit,
  );
  const title = pageTitleText(node.title, t);
  const expanded = context.expandedIds.has(node.id);
  const active = context.activePageId === node.id;
  const hasChildren = node.children.length > 0;

  return (
    <li ref={rowRef} style={rowStyle} className={cn(isDragging && "z-10")}>
      <div
        className={cn(
          "group/row flex h-7 items-center gap-0.5 rounded-md pr-1 text-sm transition-colors hover:bg-accent/60",
          active && "bg-accent text-foreground",
          isDragging && "bg-accent shadow-sm",
        )}
        style={{ paddingLeft: `${depth * 12 + 4}px` }}
      >
        <DragHandle
          label={t("tasks:pages.dragHandle", { title })}
          handleProps={handleProps}
          disabled={!context.canEdit}
          className="opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100"
        />
        <button
          type="button"
          aria-label={t(
            expanded ? "tasks:pages.collapse" : "tasks:pages.expand",
            { title },
          )}
          aria-expanded={expanded}
          onClick={() => context.toggleExpanded(node.id)}
          className={cn(
            "flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
            !hasChildren && "invisible",
          )}
        >
          <ChevronRight
            aria-hidden="true"
            className={cn(
              "size-3.5 transition-transform",
              expanded && "rotate-90",
            )}
          />
        </button>
        <Link
          to={PAGE_ROUTE}
          params={{
            workspaceId: context.workspaceId,
            projectId: context.projectId,
            pageId: node.id,
          }}
          aria-current={active ? "page" : undefined}
          className="flex min-w-0 flex-1 items-center gap-1.5 rounded-sm px-1 py-0.5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {node.icon ? (
            <span aria-hidden="true" className="w-4 shrink-0 text-center">
              {node.icon}
            </span>
          ) : (
            <FileText
              aria-hidden="true"
              className="size-3.5 shrink-0 text-muted-foreground"
            />
          )}
          <span
            className={cn(
              "truncate",
              !node.title.trim() && "text-muted-foreground",
            )}
          >
            {title}
          </span>
          {node.lockedAt ? (
            <Lock
              aria-label={t("tasks:pages.locked")}
              className="size-3 shrink-0 text-muted-foreground"
            />
          ) : null}
        </Link>
        <PageActionsMenu page={node} context={context} />
      </div>
      {hasChildren && expanded ? (
        <PageTreeLevel
          nodes={node.children}
          parentId={node.id}
          depth={depth + 1}
          context={context}
        />
      ) : null}
    </li>
  );
}
