import { publishEvent } from "../events";

export function publishSavedViewsUpdate(projectId: string) {
  return publishEvent("project-saved-view.updated", { projectId });
}
