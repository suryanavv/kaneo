import type { ReactNode } from "react";

type TableCellProps = {
  width: number;
  children: ReactNode;
};

export function TableCell({ width, children }: TableCellProps) {
  return (
    <div
      className="flex h-full shrink-0 items-stretch border-l border-border/50"
      style={{ width }}
    >
      {children}
    </div>
  );
}
