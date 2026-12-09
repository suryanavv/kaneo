import type { TFunction } from "i18next";

export function pageTitleText(title: string, t: TFunction) {
  return title.trim() || t("tasks:pages.untitled");
}
