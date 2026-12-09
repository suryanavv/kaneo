import { useTranslation } from "react-i18next";

export function EmptyValue() {
  const { t } = useTranslation();
  return (
    <span className="truncate text-muted-foreground/60">
      {t("tasks:table.empty")}
    </span>
  );
}
