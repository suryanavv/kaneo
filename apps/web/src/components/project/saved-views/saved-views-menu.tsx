import { Bookmark, ChevronDown } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/components/providers/auth-provider/hooks/use-auth";
import type { ProjectTaskView } from "@/components/project/toolbar/use-project-task-view";
import type {
  ProjectRoute,
  ProjectView,
} from "@/components/project/views/project-views";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/menu";
import createProjectSavedView from "@/fetchers/project-saved-view/create-project-saved-view";
import deleteProjectSavedView from "@/fetchers/project-saved-view/delete-project-saved-view";
import updateProjectSavedView, {
  type UpdateSavedViewInput,
} from "@/fetchers/project-saved-view/update-project-saved-view";
import { useSavedViewMutation } from "@/hooks/mutations/project-saved-view/use-saved-view-mutation";
import { useProjectSavedViews } from "@/hooks/queries/project-saved-view/use-project-saved-views";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { errorMessage } from "@/components/project/error-message";
import type { SortConfig } from "@/lib/sort-tasks";
import { toast } from "@/lib/toast";
import type { ProjectSavedView } from "@/types/project-saved-view";
import { DeleteSavedViewDialog } from "./delete-saved-view-dialog";
import { SavedViewGroup } from "./saved-view-group";
import { SavedViewNameDialog } from "./saved-view-name-dialog";
import { useActiveSavedView } from "./use-active-saved-view";
import { useApplySavedView } from "./use-apply-saved-view";
import { matchesSavedView, type ViewState } from "./view-state";

const MANUAL_SORT: SortConfig = { field: "position", direction: "asc" };
const itemClass = "h-7 cursor-pointer text-sm";

type Dialog =
  | { type: "create" }
  | { type: "rename"; view: ProjectSavedView }
  | { type: "delete"; view: ProjectSavedView };

type SavedViewsMenuProps = {
  workspaceId: string;
  projectId: string;
  currentRoute: ProjectRoute;
  currentView: ProjectView;
  controls: ProjectTaskView["filters"];
  sort?: SortConfig;
  onSortChange?: (sort: SortConfig) => void;
};

export function SavedViewsMenu({
  workspaceId,
  projectId,
  currentRoute,
  currentView,
  controls,
  sort,
  onSortChange,
}: SavedViewsMenuProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { canUpdateProjects } = useWorkspacePermission();
  const canManage = canUpdateProjects();
  const { data: views = [], isError } = useProjectSavedViews(projectId);
  const [activeId, setActiveId] = useActiveSavedView(projectId);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const apply = useApplySavedView({
    workspaceId,
    projectId,
    currentRoute,
    controls,
    onSortChange,
  });

  const current: ViewState = {
    layout: currentView,
    filters: controls.storedFilters,
    sort,
    includeSubtasks: controls.hasIncludeSubtasksOverride
      ? controls.includeSubtasks
      : null,
  };
  const active = views.find((view) => view.id === activeId);
  const modified = active ? !matchesSavedView(active, current) : false;
  const canChange = (view: ProjectSavedView) =>
    view.shared ? canManage : view.createdBy === user?.id;
  const fail = (key: string) => (error: unknown) =>
    toast.error(errorMessage(error, t(key)));

  const create = useSavedViewMutation(
    projectId,
    (input: { name: string; shared: boolean }) =>
      createProjectSavedView(projectId, {
        ...input,
        layout: current.layout,
        filters: current.filters,
        sort: current.sort ?? MANUAL_SORT,
        includeSubtasks: current.includeSubtasks,
      }),
  );
  const update = useSavedViewMutation(
    projectId,
    ({ id, ...json }: UpdateSavedViewInput & { id: string }) =>
      updateProjectSavedView(id, json),
  );
  const remove = useSavedViewMutation(projectId, deleteProjectSavedView);

  const select = (view: ProjectSavedView) => {
    setActiveId(view.id);
    apply(view);
  };

  const saveCurrentInto = (view: ProjectSavedView) =>
    update.mutate(
      {
        id: view.id,
        layout: current.layout,
        filters: current.filters,
        includeSubtasks: current.includeSubtasks,
        ...(current.sort ? { sort: current.sort } : {}),
      },
      {
        onSuccess: () => toast.success(t("tasks:savedViews.updated")),
        onError: fail("tasks:savedViews.errors.save"),
      },
    );

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="sm"
              className="max-w-48 gap-1.5 px-2 data-popup-open:bg-accent"
            />
          }
        >
          <Bookmark aria-hidden="true" />
          <span className="truncate">
            {active?.name ?? t("tasks:savedViews.title")}
          </span>
          {modified && (
            <>
              <span
                aria-hidden="true"
                className="size-1.5 shrink-0 rounded-full bg-primary"
              />
              <span className="sr-only">{t("tasks:savedViews.modified")}</span>
            </>
          )}
          <ChevronDown aria-hidden="true" className="size-3.5 opacity-60" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-56">
          {isError && (
            <DropdownMenuItem disabled className={itemClass}>
              {t("tasks:savedViews.errors.load")}
            </DropdownMenuItem>
          )}
          {!isError && views.length === 0 && (
            <DropdownMenuItem disabled className={itemClass}>
              {t("tasks:savedViews.empty")}
            </DropdownMenuItem>
          )}
          <SavedViewGroup
            label={t("tasks:savedViews.shared")}
            views={views.filter((view) => view.shared)}
            activeId={activeId}
            onSelect={select}
          />
          <SavedViewGroup
            label={t("tasks:savedViews.personal")}
            views={views.filter((view) => !view.shared)}
            activeId={activeId}
            onSelect={select}
          />
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className={itemClass}
            onClick={() => setDialog({ type: "create" })}
          >
            {t("tasks:savedViews.saveNew")}
          </DropdownMenuItem>
          {active && canChange(active) && modified && (
            <DropdownMenuItem
              className={itemClass}
              onClick={() => saveCurrentInto(active)}
            >
              {t("tasks:savedViews.update", { name: active.name })}
            </DropdownMenuItem>
          )}
          {active && canChange(active) && (
            <DropdownMenuItem
              className={itemClass}
              onClick={() => setDialog({ type: "rename", view: active })}
            >
              {t("tasks:savedViews.rename")}
            </DropdownMenuItem>
          )}
          {active && canManage && active.createdBy === user?.id && (
            <DropdownMenuItem
              className={itemClass}
              onClick={() =>
                update.mutate(
                  { id: active.id, shared: !active.shared },
                  { onError: fail("tasks:savedViews.errors.save") },
                )
              }
            >
              {active.shared
                ? t("tasks:savedViews.unshare")
                : t("tasks:savedViews.share")}
            </DropdownMenuItem>
          )}
          {active && canChange(active) && (
            <DropdownMenuItem
              className={itemClass}
              variant="destructive"
              onClick={() => setDialog({ type: "delete", view: active })}
            >
              {t("tasks:savedViews.delete")}
            </DropdownMenuItem>
          )}
          {active && (
            <DropdownMenuItem
              className={itemClass}
              onClick={() => setActiveId(null)}
            >
              {t("tasks:savedViews.deselect")}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {dialog?.type === "create" && (
        <SavedViewNameDialog
          mode="create"
          initialName=""
          canShare={canManage}
          pending={create.isPending}
          onOpenChange={(open) => !open && setDialog(null)}
          onSubmit={(name, shared) =>
            create.mutate(
              { name, shared },
              {
                onSuccess: (view) => {
                  setActiveId(view.id);
                  setDialog(null);
                  toast.success(t("tasks:savedViews.saved"));
                },
                onError: fail("tasks:savedViews.errors.save"),
              },
            )
          }
        />
      )}
      {dialog?.type === "rename" && (
        <SavedViewNameDialog
          mode="rename"
          initialName={dialog.view.name}
          canShare={false}
          pending={update.isPending}
          onOpenChange={(open) => !open && setDialog(null)}
          onSubmit={(name) =>
            update.mutate(
              { id: dialog.view.id, name },
              {
                onSuccess: () => setDialog(null),
                onError: fail("tasks:savedViews.errors.save"),
              },
            )
          }
        />
      )}
      {dialog?.type === "delete" && (
        <DeleteSavedViewDialog
          view={dialog.view}
          pending={remove.isPending}
          onOpenChange={(open) => !open && setDialog(null)}
          onConfirm={() =>
            remove.mutate(dialog.view.id, {
              onSuccess: () => {
                if (activeId === dialog.view.id) setActiveId(null);
                setDialog(null);
              },
              onError: fail("tasks:savedViews.errors.delete"),
            })
          }
        />
      )}
    </>
  );
}
