import { publishEvent } from "../events";

export function publishPageUpdate(projectId: string, pageId?: string) {
  return publishEvent("project-page.updated", { projectId, pageId });
}
