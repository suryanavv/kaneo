import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { PageSaveStatus } from "./use-page-autosave";

type PageSaveStatusProps = { status: PageSaveStatus; onRetry: () => void };

export function PageSaveStatusIndicator({
  status,
  onRetry,
}: PageSaveStatusProps) {
  const { t } = useTranslation();
  if (status === "failed") {
    return (
      <span
        role="alert"
        className="flex items-center gap-2 text-destructive-foreground text-xs"
      >
        {t("tasks:pages.save.failed")}
        <Button variant="outline" size="xs" onClick={onRetry}>
          {t("tasks:pages.save.retry")}
        </Button>
      </span>
    );
  }
  if (status === "conflict" || status === "locked") return null;
  const label =
    status === "saved"
      ? t("tasks:pages.save.saved")
      : t("tasks:pages.save.saving");
  return (
    <span aria-live="polite" className="text-muted-foreground text-xs">
      {label}
    </span>
  );
}
