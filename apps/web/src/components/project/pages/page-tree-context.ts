import type { ProjectPageSummary } from "@/types/project-page";

/** What every row in the tree needs, passed down instead of re-derived. */
export type PageTreeContext = {
  workspaceId: string;
  projectId: string;
  pages: ProjectPageSummary[];
  activePageId?: string;
  currentUserId?: string;
  canEdit: boolean;
  canDeleteAny: boolean;
  expandedIds: Set<string>;
  toggleExpanded: (id: string) => void;
  createPage: (
    parentId: string | null,
    visibility?: "project" | "private",
  ) => void;
  movePage: (id: string, parentId: string | null, position: number) => void;
  requestMove: (page: ProjectPageSummary) => void;
  requestDelete: (page: ProjectPageSummary) => void;
  setVisibility: (
    page: ProjectPageSummary,
    visibility: "project" | "private",
  ) => void;
  setLocked: (page: ProjectPageSummary, locked: boolean) => void;
};
