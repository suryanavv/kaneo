export const projectPagesKey = (projectId: string) =>
  ["project-pages", projectId] as const;

export const projectPageKey = (pageId: string) =>
  ["project-page", pageId] as const;
