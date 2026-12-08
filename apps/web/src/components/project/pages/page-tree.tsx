import { useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/components/providers/auth-provider/hooks/use-auth";
import { errorMessage } from "@/components/project/error-message";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useCreateProjectPage } from "@/hooks/mutations/project-page/use-create-project-page";
import { useDeleteProjectPage } from "@/hooks/mutations/project-page/use-delete-project-page";
import { useMoveProjectPage } from "@/hooks/mutations/project-page/use-move-project-page";
import { usePageTreeMutation } from "@/hooks/mutations/project-page/use-page-tree-mutation";
import { useProjectPages } from "@/hooks/queries/project-page/use-project-pages";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import setProjectPageLock from "@/fetchers/project-page/set-project-page-lock";
import setProjectPageVisibility from "@/fetchers/project-page/set-project-page-visibility";
import { toast } from "@/lib/toast";
import type { ProjectPageSummary } from "@/types/project-page";
import { buildPageTree, descendantIds } from "./build-page-tree";
import { DeletePageDialog } from "./delete-page-dialog";
import { MovePageDialog } from "./move-page-dialog";
import { PAGE_ROUTE, PAGES_ROUTE } from "./page-routes";
import type { PageTreeContext } from "./page-tree-context";
import { PageTreeLevel } from "./page-tree-level";
import { useExpandedPages } from "./use-expanded-pages";

type PageTreeProps = {
  workspaceId: string;
  projectId: string;
  activePageId?: string;
};

export function PageTree({
  workspaceId,
  projectId,
  activePageId,
}: PageTreeProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { canUpdateTasks, canDeleteTasks } = useWorkspacePermission();
  const { data: pages = [], isLoading, isError } = useProjectPages(projectId);
  const { expandedIds, toggleExpanded, expand } = useExpandedPages(
    pages,
    activePageId,
  );
  const [moving, setMoving] = useState<ProjectPageSummary | null>(null);
  const [deleting, setDeleting] = useState<ProjectPageSummary | null>(null);

  const createPage = useCreateProjectPage(projectId);
  const deletePage = useDeleteProjectPage(projectId);
  const movePage = useMoveProjectPage(projectId);
  const visibility = usePageTreeMutation(
    projectId,
    (input: { id: string; visibility: "project" | "private" }) =>
      setProjectPageVisibility(input.id, input.visibility),
  );
  const lock = usePageTreeMutation(
    projectId,
    (input: { id: string; locked: boolean }) =>
      setProjectPageLock(input.id, input.locked),
  );

  const tree = useMemo(() => buildPageTree(pages), [pages]);
  const fail = (key: string) => (error: unknown) =>
    toast.error(errorMessage(error, t(key)));

  const context: PageTreeContext = {
    workspaceId,
    projectId,
    pages,
    activePageId,
    currentUserId: user?.id,
    canEdit: canUpdateTasks(),
    canDeleteAny: canDeleteTasks(),
    expandedIds,
    toggleExpanded,
    createPage: (parentId, pageVisibility) =>
      createPage.mutate(
        { parentId, visibility: pageVisibility },
        {
          onSuccess: (page) => {
            if (parentId) expand(parentId);
            navigate({
              to: PAGE_ROUTE,
              params: { workspaceId, projectId, pageId: page.id },
            });
          },
          onError: fail("tasks:pages.errors.create"),
        },
      ),
    movePage: (id, parentId, position) =>
      movePage.mutate(
        { id, parentId, position },
        { onError: fail("tasks:pages.errors.move") },
      ),
    requestMove: setMoving,
    requestDelete: setDeleting,
    setVisibility: (page, next) =>
      visibility.mutate(
        { id: page.id, visibility: next },
        { onError: fail("tasks:pages.errors.update") },
      ),
    setLocked: (page, locked) =>
      lock.mutate(
        { id: page.id, locked },
        { onError: fail("tasks:pages.errors.update") },
      ),
  };

  const confirmDelete = (page: ProjectPageSummary) => {
    const removed = descendantIds(pages, page.id);
    deletePage.mutate(page.id, {
      onSuccess: () => {
        setDeleting(null);
        if (activePageId && removed.has(activePageId))
          navigate({ to: PAGES_ROUTE, params: { workspaceId, projectId } });
      },
      onError: fail("tasks:pages.errors.delete"),
    });
  };

  return (
    <nav
      aria-label={t("tasks:pages.title")}
      className="flex h-full flex-col gap-1 overflow-y-auto p-2"
    >
      <div className="flex items-center justify-between px-1 pb-1">
        <span className="font-medium text-muted-foreground text-xs">
          {t("tasks:pages.title")}
        </span>
        {context.canEdit ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={t("tasks:pages.newPage")}
                  disabled={createPage.isPending}
                />
              }
            >
              <Plus aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-44">
              <DropdownMenuItem
                className="h-7 cursor-pointer text-sm"
                onClick={() => context.createPage(null, "project")}
              >
                {t("tasks:pages.newPage")}
              </DropdownMenuItem>
              <DropdownMenuItem
                className="h-7 cursor-pointer text-sm"
                onClick={() => context.createPage(null, "private")}
              >
                {t("tasks:pages.newPrivatePage")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-1.5 px-1">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-5 w-2/3" />
        </div>
      ) : isError ? (
        <p role="alert" className="px-1 text-destructive-foreground text-sm">
          {t("tasks:pages.errors.load")}
        </p>
      ) : tree.length === 0 ? (
        <p className="px-1 text-muted-foreground text-sm">
          {t("tasks:pages.empty.tree")}
        </p>
      ) : (
        <PageTreeLevel
          nodes={tree}
          parentId={null}
          depth={0}
          context={context}
        />
      )}

      <MovePageDialog
        page={moving}
        pages={pages}
        onOpenChange={(open) => !open && setMoving(null)}
        onMove={(page, parentId) => {
          setMoving(null);
          if (parentId) expand(parentId);
          context.movePage(page.id, parentId, Number.MAX_SAFE_INTEGER);
        }}
      />
      <DeletePageDialog
        page={deleting}
        pending={deletePage.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </nav>
  );
}
