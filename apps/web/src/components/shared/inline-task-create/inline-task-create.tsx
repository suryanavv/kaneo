import { Maximize2, Plus } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import CreateTaskModal from "@/components/shared/modals/create-task-modal";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { cn } from "@/lib/cn";
import { HttpError } from "@/lib/http-error";
import { toast } from "@/lib/toast";
import { useInlineTaskCreate } from "./use-inline-task-create";

type InlineTaskCreateProps = {
  projectId: string;
  status: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  variant: "card" | "row";
};

export function InlineTaskCreate({
  projectId,
  status,
  open,
  onOpenChange,
  variant,
}: InlineTaskCreateProps) {
  const { t } = useTranslation();
  const { canCreateTasks } = useWorkspacePermission();
  const create = useInlineTaskCreate(projectId, status);
  const [title, setTitleState] = useState("");
  const [modalTitle, setModalTitle] = useState<string | null>(null);
  // Blur can fire after Escape or Enter already handled the text.
  const titleRef = useRef("");
  const setTitle = (value: string) => {
    titleRef.current = value;
    setTitleState(value);
  };

  if (!canCreateTasks()) return null;

  const close = () => {
    setTitle("");
    onOpenChange(false);
  };

  const openFullForm = (value: string) => {
    setTitle("");
    onOpenChange(false);
    setModalTitle(value);
  };

  const submit = (value: string) => {
    if (!value.trim()) return;
    // Clear at once so the next title can be typed while this one saves.
    setTitle("");
    create(value).catch((error: unknown) => {
      // A required custom field without a default can only be filled in the
      // full form, so carry the title over instead of losing it.
      if (
        error instanceof HttpError &&
        error.status === 400 &&
        /is required/.test(error.message)
      ) {
        toast.error(t("tasks:inlineCreate.requiredFields"));
        setModalTitle(value.trim());
        return;
      }
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : t("tasks:inlineCreate.createError"),
      );
    });
  };

  const isCard = variant === "card";

  return (
    <>
      {open ? (
        <div
          className={cn(
            "flex items-center gap-1",
            isCard
              ? "rounded-[10px] border border-board-card-border bg-board-card px-3 py-2 shadow-board-card"
              : "border-b border-border/50 px-4 py-1.5",
          )}
        >
          <input
            // eslint-disable-next-line jsx-a11y/no-autofocus -- the user just asked to type a title
            autoFocus
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return;
              if (event.key === "Enter" && event.shiftKey) {
                event.preventDefault();
                openFullForm(title.trim());
              } else if (event.key === "Enter") {
                event.preventDefault();
                submit(title);
              } else if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                close();
              }
            }}
            onBlur={() => {
              submit(titleRef.current);
              close();
            }}
            placeholder={t("tasks:inlineCreate.placeholder")}
            aria-label={t("tasks:inlineCreate.newTask")}
            className="min-w-0 flex-1 bg-transparent text-[13px] text-foreground outline-none placeholder:text-muted-foreground"
          />
          <button
            type="button"
            // Keep focus in the input so blurring doesn't create the task first.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => openFullForm(title.trim())}
            className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-chip-hover hover:text-foreground"
            title={t("tasks:inlineCreate.openFullForm")}
            aria-label={t("tasks:inlineCreate.openFullForm")}
          >
            <Maximize2 className="size-3.5" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          className={cn(
            "flex w-full cursor-pointer items-center gap-1.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground",
            isCard
              ? "rounded-md px-2 py-1.5 hover:bg-chip-hover"
              : "px-4 py-2 hover:bg-accent/40",
          )}
        >
          <Plus className="size-3.5" />
          {t("tasks:inlineCreate.newTask")}
        </button>
      )}

      <CreateTaskModal
        open={modalTitle !== null}
        onClose={() => setModalTitle(null)}
        projectId={projectId}
        status={status}
        initialTitle={modalTitle ?? undefined}
      />
    </>
  );
}
