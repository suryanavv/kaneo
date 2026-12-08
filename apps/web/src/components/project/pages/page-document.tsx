import { useQueryClient } from "@tanstack/react-query";
import { Lock, UserLock } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import CommentEditor from "@/components/activity/comment-editor";
import { errorMessage } from "@/components/project/error-message";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import getProjectPage from "@/fetchers/project-page/get-project-page";
import setProjectPageLock from "@/fetchers/project-page/set-project-page-lock";
import uploadProjectPageAsset from "@/fetchers/project-page/upload-project-page-asset";
import { usePageTreeMutation } from "@/hooks/mutations/project-page/use-page-tree-mutation";
import { projectPageKey } from "@/hooks/queries/project-page/project-page-keys";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { toast } from "@/lib/toast";
import type { ProjectPage } from "@/types/project-page";
import { PageIconField } from "./page-icon-field";
import { PageNotice } from "./page-notice";
import { PageSaveStatusIndicator } from "./page-save-status";
import { usePageAutosave } from "./use-page-autosave";

type PageDocumentProps = { projectId: string; page: ProjectPage };

export function PageDocument({ projectId, page }: PageDocumentProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { canUpdateTasks } = useWorkspacePermission();
  const canEditPages = canUpdateTasks();
  const editable = canEditPages && !page.lockedAt;
  const [title, setTitle] = useState(page.title);
  const [icon, setIcon] = useState(page.icon);
  const [content, setContent] = useState(page.content);
  const autosave = usePageAutosave(projectId, page.id, page.version);
  const focusedRef = useRef(false);
  const appliedVersionRef = useRef(page.version);
  const { adoptServerVersion, hasUnsaved } = autosave;
  const lock = usePageTreeMutation(projectId, (locked: boolean) =>
    setProjectPageLock(page.id, locked),
  );

  const applyServer = useCallback(
    (latest: ProjectPage) => {
      setTitle(latest.title);
      setIcon(latest.icon);
      setContent(latest.content);
      appliedVersionRef.current = latest.version;
      adoptServerVersion(latest.version);
    },
    [adoptServerVersion],
  );

  // Take in edits made elsewhere, but never under the user's cursor or over
  // edits that haven't saved yet.
  useEffect(() => {
    if (page.version === appliedVersionRef.current) return;
    if (focusedRef.current || hasUnsaved()) return;
    applyServer(page);
  }, [page, applyServer, hasUnsaved]);

  const loadLatest = () =>
    queryClient.fetchQuery({
      queryKey: projectPageKey(page.id),
      queryFn: () => getProjectPage(page.id),
      staleTime: 0,
    });

  const takeTheirs = async () => {
    const latest = await loadLatest();
    autosave.discard(latest.version);
    applyServer(latest);
  };

  const keepMine = async () => {
    const latest = await loadLatest();
    appliedVersionRef.current = latest.version;
    autosave.overwrite(latest.version, { title, icon, content });
  };

  const unlockAndSave = () =>
    lock.mutate(false, {
      onSuccess: (latest) => {
        appliedVersionRef.current = latest.version;
        autosave.overwrite(latest.version, { title, icon, content });
      },
      onError: (error) =>
        toast.error(errorMessage(error, t("tasks:pages.errors.update"))),
    });

  return (
    <article
      className="mx-auto flex w-full max-w-3xl flex-col px-6 py-8 sm:px-10"
      onFocus={() => {
        focusedRef.current = true;
      }}
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget as Node)) return;
        focusedRef.current = false;
        const latest = queryClient.getQueryData<ProjectPage>(
          projectPageKey(page.id),
        );
        if (
          latest &&
          latest.version !== appliedVersionRef.current &&
          !autosave.hasUnsaved()
        )
          applyServer(latest);
      }}
    >
      {autosave.status === "conflict" ? (
        <PageNotice
          title={t("tasks:pages.conflict.title")}
          description={t("tasks:pages.conflict.description")}
          actions={
            <>
              <Button size="xs" variant="outline" onClick={takeTheirs}>
                {t("tasks:pages.conflict.reload")}
              </Button>
              <Button size="xs" onClick={keepMine}>
                {t("tasks:pages.conflict.keepMine")}
              </Button>
            </>
          }
        />
      ) : null}
      {autosave.status === "locked" ? (
        <PageNotice
          title={t("tasks:pages.lockedConflict.title")}
          description={t("tasks:pages.lockedConflict.description")}
          actions={
            canEditPages ? (
              <Button size="xs" onClick={unlockAndSave}>
                {t("tasks:pages.lockedConflict.unlockAndSave")}
              </Button>
            ) : null
          }
        />
      ) : null}

      <div className="mb-2 flex min-h-6 items-center gap-2">
        <PageIconField
          icon={icon}
          disabled={!editable}
          onChange={(next) => {
            setIcon(next);
            autosave.schedule({ icon: next });
          }}
        />
        <div className="ml-auto flex items-center gap-2">
          {page.visibility === "private" ? (
            <Badge variant="outline" title={t("tasks:pages.privateHint")}>
              <UserLock aria-hidden="true" />
              {t("tasks:pages.private")}
            </Badge>
          ) : null}
          {page.lockedAt ? (
            <>
              <Badge variant="outline">
                <Lock aria-hidden="true" />
                {t("tasks:pages.locked")}
              </Badge>
              {canEditPages ? (
                <Button
                  size="xs"
                  variant="ghost"
                  disabled={lock.isPending}
                  onClick={() => lock.mutate(false)}
                >
                  {t("tasks:pages.unlock")}
                </Button>
              ) : null}
            </>
          ) : null}
          {canEditPages ? (
            <PageSaveStatusIndicator
              status={autosave.status}
              onRetry={() => void autosave.retry()}
            />
          ) : (
            <span className="text-muted-foreground text-xs">
              {t("tasks:pages.readOnly")}
            </span>
          )}
        </div>
      </div>

      <textarea
        value={title}
        readOnly={!editable}
        rows={1}
        maxLength={500}
        aria-label={t("tasks:pages.titleLabel")}
        placeholder={t("tasks:pages.untitled")}
        onChange={(event) => {
          const next = event.target.value.replace(/\n/g, " ");
          setTitle(next);
          autosave.schedule({ title: next });
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
        className="field-sizing-content mb-4 w-full resize-none bg-transparent font-semibold text-3xl tracking-tight outline-none placeholder:text-muted-foreground/60"
      />

      <CommentEditor
        value={content}
        readOnly={!editable}
        projectId={projectId}
        placeholder={t("tasks:pages.contentPlaceholder")}
        uploadAsset={(file) => uploadProjectPageAsset(page.id, file)}
        showQuickAttachButton={false}
        slashMenuPosition="fixed"
        onChange={(next) => {
          if (next === content) return;
          setContent(next);
          autosave.schedule({ content: next });
        }}
        className="[&_.kaneo-comment-editor-content_.ProseMirror]:min-h-[50vh] [&_.kaneo-comment-editor-content_.ProseMirror]:max-h-none [&_.kaneo-comment-editor-content_.ProseMirror]:overflow-visible [&_.kaneo-comment-editor-content_.ProseMirror]:px-0 [&_.kaneo-comment-editor-content_.ProseMirror]:text-[15px]"
      />
    </article>
  );
}
