import { SortableList } from "@/components/project/sortable/sortable-list";
import type { ProjectPageSummary } from "@/types/project-page";
import type { PageNode } from "./build-page-tree";
import type { PageTreeContext } from "./page-tree-context";
import { PageTreeItem } from "./page-tree-item";

type PageTreeLevelProps = {
  nodes: PageNode<ProjectPageSummary>[];
  parentId: string | null;
  depth: number;
  context: PageTreeContext;
};

/** One sibling group; dragging reorders within it. */
export function PageTreeLevel({
  nodes,
  parentId,
  depth,
  context,
}: PageTreeLevelProps) {
  const ids = nodes.map((node) => node.id);
  return (
    <SortableList
      ids={ids}
      onMove={(from, to) => {
        const id = ids[from];
        if (id) context.movePage(id, parentId, to);
      }}
    >
      <ul className="flex flex-col gap-px">
        {nodes.map((node) => (
          <PageTreeItem
            key={node.id}
            node={node}
            depth={depth}
            context={context}
          />
        ))}
      </ul>
    </SortableList>
  );
}
