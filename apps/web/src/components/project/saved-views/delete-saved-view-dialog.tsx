import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/components/settings/confirm-dialog";
import type { ProjectSavedView } from "@/types/project-saved-view";

type DeleteSavedViewDialogProps = {
  view: ProjectSavedView;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
};

export function DeleteSavedViewDialog({
  view,
  pending,
  onOpenChange,
  onConfirm,
}: DeleteSavedViewDialogProps) {
  const { t } = useTranslation();
  return (
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      title={t("tasks:savedViews.deleteDialog.title", { name: view.name })}
      description={
        view.shared
          ? t("tasks:savedViews.deleteDialog.sharedDescription")
          : t("tasks:savedViews.deleteDialog.description")
      }
      confirmLabel={t("tasks:savedViews.deleteDialog.confirm")}
      pendingLabel={t("tasks:savedViews.deleteDialog.deleting")}
      pending={pending}
      destructive
      onConfirm={onConfirm}
    />
  );
}
