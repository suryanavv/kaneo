import type { client } from "@kaneo/libs";
import type { InferResponseType } from "hono/client";

export type ProjectSavedView = InferResponseType<
  (typeof client)["project-saved-view"]["project"][":projectId"]["$get"],
  200
>[number];
