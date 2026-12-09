import { useCallback, useMemo } from "react";
import type { CustomFieldDefinition } from "@/components/project/custom-fields/types";
import useGetCustomFieldsByProject from "@/hooks/queries/custom-field/use-get-custom-fields-by-project";
import { useStoredState } from "@/hooks/use-stored-state";
import { useUserPreferencesStore } from "@/store/user-preferences";
import {
  buildTableColumns,
  clampWidth,
  parseColumnWidths,
  type TableColumnWidths,
} from "./table-columns";

const NO_FIELDS: CustomFieldDefinition[] = [];
const NO_WIDTHS: TableColumnWidths = {};

/** The table's columns for a project, with widths kept per browser. */
export function useTableColumns(projectId: string) {
  const { data } = useGetCustomFieldsByProject(projectId) as {
    data: CustomFieldDefinition[] | undefined;
  };
  const fields = data ?? NO_FIELDS;
  const showPriority = useUserPreferencesStore((state) => state.showPriority);
  const showAssignees = useUserPreferencesStore((state) => state.showAssignees);
  const showLabels = useUserPreferencesStore((state) => state.showLabels);
  const showDueDates = useUserPreferencesStore((state) => state.showDueDates);
  const hiddenCardFieldIds = useUserPreferencesStore(
    (state) => state.hiddenCardFieldIds,
  );
  const [widths, setWidths] = useStoredState(
    projectId ? `kaneo:table-widths:${projectId}` : null,
    parseColumnWidths,
    NO_WIDTHS,
  );

  const columns = useMemo(
    () =>
      buildTableColumns(
        {
          showPriority,
          showAssignees,
          showLabels,
          showDueDates,
          hiddenCardFieldIds,
        },
        fields,
        widths,
      ),
    [
      showPriority,
      showAssignees,
      showLabels,
      showDueDates,
      hiddenCardFieldIds,
      fields,
      widths,
    ],
  );

  const setWidth = useCallback(
    (columnId: string, width: number) =>
      setWidths((current) => ({ ...current, [columnId]: clampWidth(width) })),
    [setWidths],
  );

  return { columns, setWidth };
}
