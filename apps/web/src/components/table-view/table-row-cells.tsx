import { useMemo } from "react";
import { valuesByTask } from "@/components/custom-fields/card-fields";
import useGetCustomFieldValuesByProject from "@/hooks/queries/custom-field/use-get-custom-field-values-by-project";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import type Task from "@/types/task";
import { AssigneeCell } from "./cells/assignee-cell";
import { CreatedCell } from "./cells/created-cell";
import { CustomFieldCell } from "./cells/custom-field-cell";
import { DueDateCell } from "./cells/due-date-cell";
import { LabelsCell } from "./cells/labels-cell";
import { PriorityCell } from "./cells/priority-cell";
import { StartDateCell } from "./cells/start-date-cell";
import { StatusCell } from "./cells/status-cell";
import { TableCell } from "./cells/table-cell";
import { moveCellFocus } from "./move-cell-focus";
import type { TableColumn } from "./table-columns";
import { useSaveTableField } from "./use-save-table-field";

type TableRowCellsProps = {
  task: Task;
  columns: TableColumn[];
  workspaceId: string;
  isCompleted: boolean;
  assigneeName: string | null | undefined;
  assigneeImage: string | null | undefined;
};

export function TableRowCells({
  task,
  columns,
  workspaceId,
  isCompleted,
  assigneeName,
  assigneeImage,
}: TableRowCellsProps) {
  const { data: allValues } = useGetCustomFieldValuesByProject(task.projectId);
  const { canUpdateTasks } = useWorkspacePermission();
  const canEdit = canUpdateTasks();
  const saveField = useSaveTableField(task.projectId);
  const values = useMemo(() => {
    const entries = allValues
      ? (valuesByTask(allValues).get(task.id) ?? [])
      : [];
    return new Map(entries.map((entry) => [entry.fieldId, entry.value ?? ""]));
  }, [allValues, task.id]);

  const cell = (column: TableColumn) => {
    switch (column.kind) {
      case "status":
        return <StatusCell task={task} />;
      case "priority":
        return <PriorityCell task={task} />;
      case "assignee":
        return (
          <AssigneeCell
            task={task}
            workspaceId={workspaceId}
            name={assigneeName}
            image={assigneeImage}
          />
        );
      case "labels":
        return <LabelsCell task={task} workspaceId={workspaceId} />;
      case "startDate":
        return <StartDateCell task={task} />;
      case "dueDate":
        return <DueDateCell task={task} isCompleted={isCompleted} />;
      case "created":
        return <CreatedCell task={task} />;
      case "field": {
        const field = column.field;
        if (!field) return null;
        return (
          <CustomFieldCell
            field={field}
            value={values.get(field.id) ?? ""}
            canEdit={canEdit}
            onChange={(value) => saveField(task.id, field, value)}
          />
        );
      }
    }
  };

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- arrow keys between the focusable cells
    <div
      className="flex h-full shrink-0 items-stretch"
      onKeyDown={(event) => {
        if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey)
          return;
        if (moveCellFocus(event.target as Element, event.key)) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      {columns.map((column) => (
        <TableCell key={column.id} width={column.width}>
          {cell(column)}
        </TableCell>
      ))}
    </div>
  );
}
