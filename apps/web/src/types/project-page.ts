import type { client } from "@kaneo/libs";
import type { InferResponseType } from "hono/client";

export type ProjectPageSummary = InferResponseType<
  (typeof client)["project-page"]["project"][":projectId"]["$get"],
  200
>[number];

export type ProjectPage = InferResponseType<
  (typeof client)["project-page"][":id"]["$get"],
  200
>;
