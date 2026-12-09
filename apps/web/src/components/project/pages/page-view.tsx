import { FileQuestion } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { useProjectPage } from "@/hooks/queries/project-page/use-project-page";
import { PageDocument } from "./page-document";

type PageViewProps = { projectId: string; pageId: string };

export function PageView({ projectId, pageId }: PageViewProps) {
  const { t } = useTranslation();
  const { data: page, isLoading, isError } = useProjectPage(pageId);

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-10 py-10">
        <Skeleton className="h-9 w-1/2" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
    );
  }

  if (isError || !page) {
    return (
      <Empty className="h-full">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileQuestion />
          </EmptyMedia>
          <EmptyTitle>{t("tasks:pages.notFound.title")}</EmptyTitle>
          <EmptyDescription>
            {t("tasks:pages.notFound.description")}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return <PageDocument key={page.id} projectId={projectId} page={page} />;
}
