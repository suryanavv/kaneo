import { Check } from "lucide-react";
import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
} from "@/components/ui/menu";
import type { ProjectSavedView } from "@/types/project-saved-view";

type SavedViewGroupProps = {
  label: string;
  views: ProjectSavedView[];
  activeId: string | null;
  onSelect: (view: ProjectSavedView) => void;
};

export function SavedViewGroup({
  label,
  views,
  activeId,
  onSelect,
}: SavedViewGroupProps) {
  if (views.length === 0) return null;
  return (
    <DropdownMenuGroup>
      <DropdownMenuLabel>{label}</DropdownMenuLabel>
      {views.map((view) => (
        <DropdownMenuItem
          key={view.id}
          className="h-7 cursor-pointer text-sm"
          onClick={() => onSelect(view)}
        >
          <span className="min-w-0 flex-1 truncate">{view.name}</span>
          {view.id === activeId && (
            <Check aria-hidden="true" className="size-3.5" />
          )}
        </DropdownMenuItem>
      ))}
    </DropdownMenuGroup>
  );
}
