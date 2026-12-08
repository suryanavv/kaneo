type Placeable = { id: string; parentId: string | null; position: number };

/** Returns the pages with one moved to `position` among `parentId`'s children. */
export function placePage<T extends Placeable>(
  pages: T[],
  id: string,
  parentId: string | null,
  position: number,
): T[] {
  const moving = pages.find((page) => page.id === id);
  if (!moving) return pages;
  const siblings = pages
    .filter((page) => page.parentId === parentId && page.id !== id)
    .sort((a, b) => a.position - b.position);
  siblings.splice(Math.min(position, siblings.length), 0, {
    ...moving,
    parentId,
  });
  const placed = new Map(
    siblings.map((page, index) => [page.id, { ...page, position: index }]),
  );
  return pages.map((page) => placed.get(page.id) ?? page);
}
