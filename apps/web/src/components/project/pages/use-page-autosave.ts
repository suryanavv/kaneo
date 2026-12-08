import { useCallback, useEffect, useRef, useState } from "react";
import { useUpdateProjectPage } from "@/hooks/mutations/project-page/use-update-project-page";
import { HttpError } from "@/lib/http-error";

export type PageDraft = {
  title?: string;
  icon?: string | null;
  content?: string;
};
export type PageSaveStatus =
  | "saved"
  | "pending"
  | "saving"
  | "failed"
  | "conflict"
  | "locked";

const SAVE_DELAY_MS = 700;

/**
 * Debounced page autosave. Each save carries the version it was based on, so
 * a concurrent edit elsewhere surfaces as a conflict instead of being lost.
 */
export function usePageAutosave(
  projectId: string,
  pageId: string,
  serverVersion: number,
) {
  const update = useUpdateProjectPage(projectId);
  // A ref keeps `flush` stable, so the unmount save below runs only on unmount.
  const saveRef = useRef(update.mutateAsync);
  saveRef.current = update.mutateAsync;
  const [status, setStatus] = useState<PageSaveStatus>("saved");
  const versionRef = useRef(serverVersion);
  const pendingRef = useRef<PageDraft>({});
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savingRef = useRef(false);
  const blockedRef = useRef(false);

  const flush = useCallback(async () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    if (savingRef.current) return;
    savingRef.current = true;
    // Edits made while a save is in flight go out in the next round.
    while (!blockedRef.current && Object.keys(pendingRef.current).length > 0) {
      const draft = pendingRef.current;
      pendingRef.current = {};
      setStatus("saving");
      try {
        const page = await saveRef.current({
          id: pageId,
          ...draft,
          version: versionRef.current,
        });
        versionRef.current = page.version;
        setStatus("saved");
      } catch (error) {
        // Keep the unsaved edits so nothing typed is lost.
        pendingRef.current = { ...draft, ...pendingRef.current };
        const code = error instanceof HttpError ? error.code : undefined;
        if (code === "PAGE_VERSION_CONFLICT" || code === "PAGE_LOCKED") {
          blockedRef.current = true;
          setStatus(code === "PAGE_LOCKED" ? "locked" : "conflict");
        } else {
          setStatus("failed");
        }
        break;
      }
    }
    savingRef.current = false;
  }, [pageId]);

  const schedule = useCallback(
    (draft: PageDraft) => {
      pendingRef.current = { ...pendingRef.current, ...draft };
      if (blockedRef.current) return;
      setStatus("pending");
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => void flush(), SAVE_DELAY_MS);
    },
    [flush],
  );

  /** Adopt the server's latest version, e.g. after a remote edit was loaded. */
  const adoptServerVersion = useCallback((version: number) => {
    versionRef.current = version;
  }, []);

  /** Drop local edits after the user chose the other version. */
  const discard = useCallback((version: number) => {
    pendingRef.current = {};
    blockedRef.current = false;
    versionRef.current = version;
    setStatus("saved");
  }, []);

  /** Save local edits on top of the given (newer) server version. */
  const overwrite = useCallback(
    (version: number, draft: PageDraft) => {
      blockedRef.current = false;
      versionRef.current = version;
      pendingRef.current = { ...pendingRef.current, ...draft };
      void flush();
    },
    [flush],
  );

  const hasUnsaved = useCallback(
    () =>
      savingRef.current ||
      blockedRef.current ||
      Object.keys(pendingRef.current).length > 0,
    [],
  );

  // Save what's left when leaving the page.
  useEffect(
    () => () => {
      if (timerRef.current) void flush();
    },
    [flush],
  );

  return {
    status,
    schedule,
    flush,
    retry: flush,
    discard,
    overwrite,
    adoptServerVersion,
    hasUnsaved,
  };
}
