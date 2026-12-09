import { FileText } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ProjectPageSummary } from "@/types/project-page";
import { descendantIds } from "./build-page-tree";
import { pageTitleText } from "./page-title-text";

type MovePageDialogProps = {
  page: ProjectPageSummary | null;
  pages: ProjectPageSummary[];
  onOpenChange: (open: boolean) => void;
  onMove: (page: ProjectPageSummary, parentId: string | null) => void;
};

export function MovePageDialog({
  page,
  pages,
  onOpenChange,
  onMove,
}: MovePageDialogProps) {
  const { t } = useTranslation();
  // A page can't go inside itself, and private and shared pages don't mix.
  const targets = useMemo(() => {
    if (!page) return [];
    const excluded = descendantIds(pages, page.id);
    return pages.filter(
      (candidate) =>
        !excluded.has(candidate.id) &&
        candidate.visibility === page.visibility &&
        candidate.id !== page.parentId,
    );
  }, [page, pages]);

  const optionClass =
    "flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <Dialog open={page !== null} onOpenChange={onOpenChange}>
      <DialogPopup className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {t("tasks:pages.moveDialog.title", {
              title: page ? pageTitleText(page.title, t) : "",
            })}
          </DialogTitle>
          <DialogDescription>
            {t("tasks:pages.moveDialog.description")}
          </DialogDescription>
        </DialogHeader>
        <DialogPanel className="max-h-80 overflow-y-auto">
          <ul className="flex flex-col gap-px">
            {page?.parentId ? (
              <li>
                <button
                  type="button"
                  className={optionClass}
                  onClick={() => onMove(page, null)}
                >
                  {t("tasks:pages.moveDialog.topLevel")}
                </button>
              </li>
            ) : null}
            {targets.map((target) => (
              <li key={target.id}>
                <button
                  type="button"
                  className={optionClass}
                  onClick={() => page && onMove(page, target.id)}
                >
                  {target.icon ? (
                    <span aria-hidden="true">{target.icon}</span>
                  ) : (
                    <FileText
                      aria-hidden="true"
                      className="size-3.5 text-muted-foreground"
                    />
                  )}
                  <span className="truncate">
                    {pageTitleText(target.title, t)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {targets.length === 0 && !page?.parentId ? (
            <p className="px-2 py-4 text-muted-foreground text-sm">
              {t("tasks:pages.moveDialog.empty")}
            </p>
          ) : null}
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}
