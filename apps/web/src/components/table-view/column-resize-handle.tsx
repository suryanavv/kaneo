import { useRef } from "react";
import { useTranslation } from "react-i18next";

type ColumnResizeHandleProps = {
  label: string;
  width: number;
  onResize: (width: number) => void;
};

const STEP = 16;

export function ColumnResizeHandle({
  label,
  width,
  onResize,
}: ColumnResizeHandleProps) {
  const { t } = useTranslation();
  const drag = useRef<{ x: number; width: number } | null>(null);
  const frame = useRef(0);

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a focusable separator is the ARIA pattern for resizing
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={t("tasks:table.resizeColumn", { column: label })}
      aria-valuenow={width}
      tabIndex={0}
      className="absolute inset-y-0 -right-1 z-10 w-2 cursor-col-resize touch-none outline-none after:absolute after:inset-y-1 after:left-1/2 after:w-px after:-translate-x-1/2 hover:after:bg-ring focus-visible:after:bg-ring"
      onPointerDown={(event) => {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, width };
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        if (!start) return;
        const next = start.width + event.clientX - start.x;
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => onResize(next));
      }}
      onPointerUp={() => {
        drag.current = null;
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          event.stopPropagation();
          onResize(width + (event.key === "ArrowRight" ? STEP : -STEP));
        }
      }}
    />
  );
}
