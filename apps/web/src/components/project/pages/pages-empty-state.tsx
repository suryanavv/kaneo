import { FileText } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

export function PagesEmptyState() {
  const { t } = useTranslation();
  return (
    <Empty className="h-full">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <FileText />
        </EmptyMedia>
        <EmptyTitle>{t("tasks:pages.empty.title")}</EmptyTitle>
        <EmptyDescription>
          {t("tasks:pages.empty.description")}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
