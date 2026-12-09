import { useCallback } from "react";
import { useStoredState, writeStoredState } from "@/hooks/use-stored-state";

const activeViewKey = (projectId: string) => `kaneo:saved-view:${projectId}`;
const parseId = (raw: unknown) => (typeof raw === "string" ? raw : null);

/** The saved view last applied in this project, remembered per browser. */
export function useActiveSavedView(projectId: string) {
  const key = activeViewKey(projectId);
  const [activeId, setStored] = useStoredState(key, parseId, null);
  const setActiveId = useCallback(
    (id: string | null) => {
      // Applying a view can switch routes, which remounts this hook before
      // its own effect would have stored the id.
      writeStoredState(key, id);
      setStored(id);
    },
    [key, setStored],
  );
  return [activeId, setActiveId] as const;
}
