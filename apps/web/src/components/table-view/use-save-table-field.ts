import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import type { CustomFieldDefinition } from "@/components/project/custom-fields/types";
import useSetCustomFieldValue from "@/hooks/mutations/custom-field/use-set-custom-field-value";
import type { CustomFieldValue } from "@/hooks/queries/custom-field/use-get-custom-field-values-by-project";
import { toast } from "@/lib/toast";

/** Saves a custom field from a table cell, showing the value at once. */
export function useSaveTableField(projectId: string) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { mutate } = useSetCustomFieldValue();

  return useCallback(
    (taskId: string, field: CustomFieldDefinition, value: string) => {
      const key = ["custom-field-values", projectId];
      queryClient.setQueryData<CustomFieldValue[]>(key, (values) => {
        if (!values) return values;
        const index = values.findIndex(
          (entry) => entry.taskId === taskId && entry.fieldId === field.id,
        );
        if (index !== -1)
          return values.map((entry, i) =>
            i === index ? { ...entry, value } : entry,
          );
        return [
          ...values,
          {
            id: `pending:${taskId}:${field.id}`,
            taskId,
            fieldId: field.id,
            value,
            fieldName: field.name,
            fieldPosition: field.position,
            fieldType: field.type,
            fieldOptions: field.options,
          },
        ];
      });
      mutate(
        { taskId, fieldId: field.id, value, projectId },
        {
          onError: (error) => {
            void queryClient.invalidateQueries({ queryKey: key });
            toast.error(
              error instanceof Error && error.message
                ? error.message
                : t("tasks:customFields.saveError", { field: field.name }),
            );
          },
        },
      );
    },
    [mutate, projectId, queryClient, t],
  );
}
