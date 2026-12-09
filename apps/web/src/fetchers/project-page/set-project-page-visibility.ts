import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function setProjectPageVisibility(
  id: string,
  visibility: "project" | "private",
) {
  const response = await client["project-page"][":id"].visibility.$put({
    param: { id },
    json: { visibility },
  });
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}

export default setProjectPageVisibility;
