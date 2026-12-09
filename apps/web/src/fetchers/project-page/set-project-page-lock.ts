import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function setProjectPageLock(id: string, locked: boolean) {
  const response = await client["project-page"][":id"].lock.$put({
    param: { id },
    json: { locked },
  });
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}

export default setProjectPageLock;
