import { SmilePlus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverPopup, PopoverTrigger } from "@/components/ui/popover";

type PageIconFieldProps = {
  icon: string | null;
  disabled: boolean;
  onChange: (icon: string | null) => void;
};

/** An emoji shown before the title; typed or pasted from the OS picker. */
export function PageIconField({
  icon,
  disabled,
  onChange,
}: PageIconFieldProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(icon ?? "");

  if (disabled) {
    return icon ? (
      <span aria-hidden="true" className="text-4xl leading-none">
        {icon}
      </span>
    ) : null;
  }

  const save = () => {
    const next = value.trim().slice(0, 16);
    onChange(next || null);
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setValue(icon ?? "");
      }}
    >
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={t("tasks:pages.icon.label")}
            className={
              icon
                ? "rounded-md text-4xl leading-none outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
                : "flex items-center gap-1.5 rounded-md px-1.5 py-1 text-muted-foreground text-xs outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            }
          />
        }
      >
        {icon ?? (
          <>
            <SmilePlus aria-hidden="true" className="size-3.5" />
            {t("tasks:pages.icon.add")}
          </>
        )}
      </PopoverTrigger>
      <PopoverPopup className="w-60" align="start">
        <form
          className="flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <Input
            autoFocus
            value={value}
            maxLength={16}
            aria-label={t("tasks:pages.icon.label")}
            placeholder={t("tasks:pages.icon.placeholder")}
            onChange={(event) => setValue(event.target.value)}
          />
          <div className="flex justify-end gap-2">
            {icon ? (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => {
                  onChange(null);
                  setOpen(false);
                }}
              >
                {t("tasks:pages.icon.remove")}
              </Button>
            ) : null}
            <Button type="submit" size="xs">
              {t("tasks:pages.icon.save")}
            </Button>
          </div>
        </form>
      </PopoverPopup>
    </Popover>
  );
}
