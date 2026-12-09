import { CheckboxMark } from "@/components/custom-fields/checkbox-mark";
import { CustomFieldPopover } from "@/components/custom-fields/custom-field-popover";
import { formatCustomFieldValue } from "@/components/custom-fields/format-custom-field-value";
import type { CustomFieldDefinition } from "@/components/project/custom-fields/types";
import { stopCardEvents } from "@/components/task-chips/stop-card-events";
import { EmptyValue } from "./empty-value";
import { tableCellButtonClass } from "./table-cell-class";

type CustomFieldCellProps = {
  field: CustomFieldDefinition;
  value: string;
  canEdit: boolean;
  onChange: (value: string) => void;
};

export function CustomFieldCell({
  field,
  value,
  canEdit,
  onChange,
}: CustomFieldCellProps) {
  if (field.type === "boolean") {
    const checked = value === "true";
    return (
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        aria-label={field.name}
        data-table-cell
        disabled={!canEdit}
        className={tableCellButtonClass}
        {...stopCardEvents}
        onClick={(event) => {
          event.stopPropagation();
          onChange(checked ? "false" : "true");
        }}
      >
        <CheckboxMark checked={checked} />
      </button>
    );
  }

  const display = formatCustomFieldValue(field.type, value, "medium");
  const button = (
    <button
      type="button"
      data-table-cell
      aria-label={field.name}
      disabled={!canEdit}
      title={display?.text}
      className={tableCellButtonClass}
      {...stopCardEvents}
    >
      {display ? (
        <>
          <span className="truncate">{display.text}</span>
          {!!display.more && (
            <span className="shrink-0 text-muted-foreground">
              +{display.more}
            </span>
          )}
        </>
      ) : (
        <EmptyValue />
      )}
    </button>
  );

  if (!canEdit) return button;
  return (
    <CustomFieldPopover field={field} value={value} onChange={onChange}>
      {button}
    </CustomFieldPopover>
  );
}
