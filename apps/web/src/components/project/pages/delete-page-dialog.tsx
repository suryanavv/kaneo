import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/components/settings/confirm-dialog";
import type { ProjectPageSummary } from "@/types/project-page";
import { pageTitleText } from "./page-title-text";

type DeletePageDialogProps = {
  page: ProjectPageSummary | null;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (page: ProjectPageSummary) => void;
};

export function DeletePageDialog({
  page,
  pending,
  onOpenChange,
  onConfirm,
}: DeletePageDialogProps) {
  const { t } = useTranslation();
  return (
    <ConfirmDialog
      open={page !== null}
      onOpenChange={onOpenChange}
      title={t("tasks:pages.deleteDialog.title", {
        title: page ? pageTitleText(page.title, t) : "",
      })}
      description={t("tasks:pages.deleteDialog.description")}
      confirmLabel={t("tasks:pages.delete")}
      pendingLabel={t("tasks:pages.deleteDialog.deleting")}
      pending={pending}
      onConfirm={() => page && onConfirm(page)}
    />
  );
}
