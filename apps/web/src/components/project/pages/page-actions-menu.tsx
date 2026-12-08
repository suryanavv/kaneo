import {
  FilePlus,
  FolderInput,
  Globe,
  Link as LinkIcon,
  Lock,
  LockOpen,
  MoreHorizontal,
  Trash2,
  UserLock,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/menu";
import { toast } from "@/lib/toast";
import type { ProjectPageSummary } from "@/types/project-page";
import type { PageTreeContext } from "./page-tree-context";
import { pageTitleText } from "./page-title-text";

type PageActionsMenuProps = {
  page: ProjectPageSummary;
  context: PageTreeContext;
};

const itemClass = "h-7 cursor-pointer text-sm";

export function PageActionsMenu({ page, context }: PageActionsMenuProps) {
  const { t } = useTranslation();
  const isCreator = page.createdBy === context.currentUserId;
  const canDelete = context.canEdit && (isCreator || context.canDeleteAny);
  const canChangeVisibility = context.canEdit && isCreator && !page.parentId;

  const copyLink = () => {
    const url = `${window.location.origin}/dashboard/workspace/${context.workspaceId}/project/${context.projectId}/pages/${page.id}`;
    void navigator.clipboard.writeText(url);
    toast.success(t("tasks:pages.linkCopied"), { icon: LinkIcon });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label={t("tasks:pages.actions", {
              title: pageTitleText(page.title, t),
            })}
            onPointerDown={(event) => event.stopPropagation()}
            className="flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground opacity-0 outline-none hover:bg-accent focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring group-hover/row:opacity-100 data-popup-open:opacity-100"
          />
        }
      >
        <MoreHorizontal aria-hidden="true" className="size-3.5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-48" align="start" side="right">
        {context.canEdit ? (
          <>
            <DropdownMenuItem
              className={itemClass}
              onClick={() => context.createPage(page.id)}
            >
              <FilePlus className="text-muted-foreground" />
              {t("tasks:pages.addSubpage")}
            </DropdownMenuItem>
            <DropdownMenuItem
              className={itemClass}
              onClick={() => context.requestMove(page)}
            >
              <FolderInput className="text-muted-foreground" />
              {t("tasks:pages.moveTo")}
            </DropdownMenuItem>
            <DropdownMenuItem
              className={itemClass}
              onClick={() => context.setLocked(page, !page.lockedAt)}
            >
              {page.lockedAt ? (
                <LockOpen className="text-muted-foreground" />
              ) : (
                <Lock className="text-muted-foreground" />
              )}
              {t(page.lockedAt ? "tasks:pages.unlock" : "tasks:pages.lock")}
            </DropdownMenuItem>
            {canChangeVisibility ? (
              <DropdownMenuItem
                className={itemClass}
                onClick={() =>
                  context.setVisibility(
                    page,
                    page.visibility === "private" ? "project" : "private",
                  )
                }
              >
                {page.visibility === "private" ? (
                  <Globe className="text-muted-foreground" />
                ) : (
                  <UserLock className="text-muted-foreground" />
                )}
                {t(
                  page.visibility === "private"
                    ? "tasks:pages.makeShared"
                    : "tasks:pages.makePrivate",
                )}
              </DropdownMenuItem>
            ) : null}
          </>
        ) : null}
        <DropdownMenuItem className={itemClass} onClick={copyLink}>
          <LinkIcon className="text-muted-foreground" />
          {t("tasks:pages.copyLink")}
        </DropdownMenuItem>
        {canDelete ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className={itemClass}
              variant="destructive"
              onClick={() => context.requestDelete(page)}
            >
              <Trash2 />
              {t("tasks:pages.delete")}
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
