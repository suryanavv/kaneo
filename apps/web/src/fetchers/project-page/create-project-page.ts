import { client } from "@kaneo/libs";
import type { InferRequestType } from "hono/client";
import { HttpError } from "@/lib/http-error";

export type CreateProjectPageInput = InferRequestType<
  (typeof client)["project-page"]["project"][":projectId"]["$post"]
>["json"];

async function createProjectPage(
  projectId: string,
  json: CreateProjectPageInput,
) {
  const response = await client["project-page"].project[":projectId"].$post({
    param: { projectId },
    json,
  });
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}

export default createProjectPage;
