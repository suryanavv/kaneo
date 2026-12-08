import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function moveProjectPage(
  id: string,
  json: { parentId: string | null; position: number },
) {
  const response = await client["project-page"][":id"].move.$put({
    param: { id },
    json,
  });
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}

export default moveProjectPage;
