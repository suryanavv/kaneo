import { useCallback, useEffect, useState } from "react";
import type { ProjectPageSummary } from "@/types/project-page";
import { pageAncestors } from "./build-page-tree";

/** Expanded tree rows; the open page's ancestors are always opened. */
export function useExpandedPages(
  pages: ProjectPageSummary[],
  activePageId?: string,
) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (!activePageId) return;
    const ancestors = pageAncestors(pages, activePageId);
    if (ancestors.length === 0) return;
    setExpandedIds((current) => {
      if (ancestors.every((page) => current.has(page.id))) return current;
      const next = new Set(current);
      for (const page of ancestors) next.add(page.id);
      return next;
    });
  }, [pages, activePageId]);

  const toggleExpanded = useCallback((id: string) => {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const expand = useCallback((id: string) => {
    setExpandedIds((current) =>
      current.has(id) ? current : new Set(current).add(id),
    );
  }, []);

  return { expandedIds, toggleExpanded, expand };
}
