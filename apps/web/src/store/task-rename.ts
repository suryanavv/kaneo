import { create } from "zustand";

/** The one task title being edited in place on a board, list or table. */
type TaskRenameState = {
  renamingTaskId: string | null;
  startRename: (taskId: string) => void;
  stopRename: () => void;
};

export const useTaskRenameStore = create<TaskRenameState>((set) => ({
  renamingTaskId: null,
  startRename: (taskId) => set({ renamingTaskId: taskId }),
  stopRename: () => set({ renamingTaskId: null }),
}));
