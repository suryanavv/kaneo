import type { ReactNode } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type PageNoticeProps = {
  title: string;
  description: string;
  actions?: ReactNode;
};

export function PageNotice({ title, description, actions }: PageNoticeProps) {
  return (
    <Alert variant="warning" className="mb-4">
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        {description}
        {actions ? <div className="mt-2 flex gap-2">{actions}</div> : null}
      </AlertDescription>
    </Alert>
  );
}
