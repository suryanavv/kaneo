type TreeInput = { id: string; parentId: string | null; position: number };

export type PageNode<T extends TreeInput> = T & { children: PageNode<T>[] };

/** Nests pages under their parents, siblings ordered by position. */
export function buildPageTree<T extends TreeInput>(pages: T[]): PageNode<T>[] {
  const nodes = new Map<string, PageNode<T>>(
    pages.map((page) => [page.id, { ...page, children: [] }]),
  );
  const roots: PageNode<T>[] = [];
  for (const node of nodes.values()) {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined;
    // A parent that isn't in the list is hidden from this user; show the page
    // at the top level rather than dropping it.
    (parent ? parent.children : roots).push(node);
  }
  const sort = (list: PageNode<T>[]) => {
    list.sort((a, b) => a.position - b.position);
    for (const node of list) sort(node.children);
  };
  sort(roots);
  return roots;
}

/** Ids of the page and every page nested under it. */
export function descendantIds<T extends TreeInput>(
  pages: T[],
  pageId: string,
): Set<string> {
  const ids = new Set([pageId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const page of pages) {
      if (page.parentId && ids.has(page.parentId) && !ids.has(page.id)) {
        ids.add(page.id);
        grew = true;
      }
    }
  }
  return ids;
}

/** The page's ancestors from the top level down, excluding the page. */
export function pageAncestors<T extends TreeInput>(
  pages: T[],
  pageId: string,
): T[] {
  const byId = new Map(pages.map((page) => [page.id, page]));
  const chain: T[] = [];
  let current = byId.get(pageId)?.parentId;
  while (current && chain.length < 64) {
    const page = byId.get(current);
    if (!page) break;
    chain.unshift(page);
    current = page.parentId;
  }
  return chain;
}
