import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function getProjectPage(id: string) {
  const response = await client["project-page"][":id"].$get({ param: { id } });
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}

export default getProjectPage;
