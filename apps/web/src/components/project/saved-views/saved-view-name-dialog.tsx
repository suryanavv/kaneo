import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/components/settings/confirm-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const NAME_MAX = 80;

type SavedViewNameDialogProps = {
  mode: "create" | "rename";
  initialName: string;
  /** Offer the "share with project" choice; only when creating. */
  canShare: boolean;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (name: string, shared: boolean) => void;
};

export function SavedViewNameDialog({
  mode,
  initialName,
  canShare,
  pending,
  onOpenChange,
  onSubmit,
}: SavedViewNameDialogProps) {
  const { t } = useTranslation();
  const nameId = useId();
  const shareId = useId();
  const [name, setName] = useState(initialName);
  const [shared, setShared] = useState(false);
  const trimmed = name.trim();
  const submit = () => {
    if (trimmed && !pending) onSubmit(trimmed, shared);
  };

  return (
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      title={
        mode === "create"
          ? t("tasks:savedViews.dialog.createTitle")
          : t("tasks:savedViews.dialog.renameTitle")
      }
      confirmLabel={t("tasks:savedViews.dialog.save")}
      pendingLabel={t("tasks:savedViews.dialog.saving")}
      pending={pending}
      confirmDisabled={!trimmed}
      onConfirm={submit}
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={nameId}>
            {t("tasks:savedViews.dialog.nameLabel")}
          </Label>
          <Input
            id={nameId}
            autoFocus
            value={name}
            maxLength={NAME_MAX}
            placeholder={t("tasks:savedViews.dialog.namePlaceholder")}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              submit();
            }}
          />
        </div>
        {mode === "create" && canShare && (
          <div className="flex items-center gap-2">
            <Checkbox
              id={shareId}
              checked={shared}
              onCheckedChange={(checked) => setShared(checked === true)}
            />
            <Label htmlFor={shareId} className="font-normal">
              {t("tasks:savedViews.dialog.shareLabel")}
            </Label>
          </div>
        )}
      </div>
    </ConfirmDialog>
  );
}
