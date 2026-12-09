import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";
import { getImageAltText, isSupportedImageFile } from "@/lib/upload-task-image";

/** Uploads a file into a page and returns what the editor inserts. */
async function uploadProjectPageAsset(pageId: string, file: File) {
  if (file.size <= 0)
    throw new Error("Only non-empty file uploads are supported.");
  const filename = file.name || "file";
  const contentType = file.type || "application/octet-stream";
  const input = { filename, contentType, size: file.size };

  const created = await client["project-page"][":id"]["image-upload"].$put({
    param: { id: pageId },
    json: input,
  });
  if (!created.ok) throw await HttpError.fromResponse(created);
  const upload = await created.json();

  const stored = await fetch(upload.uploadUrl, {
    method: "PUT",
    headers: upload.headers,
    body: file,
  });
  if (!stored.ok) throw new Error("Failed to upload file to storage.");

  const finalized = await client["project-page"][":id"][
    "image-upload"
  ].finalize.$post({
    param: { id: pageId },
    json: { ...input, key: upload.key },
  });
  if (!finalized.ok) throw await HttpError.fromResponse(finalized);
  const asset = await finalized.json();

  const isImage = isSupportedImageFile(file);
  return {
    url: asset.url,
    alt: getImageAltText(filename),
    filename,
    kind: isImage ? ("image" as const) : ("attachment" as const),
    mimeType: contentType,
    size: file.size,
  };
}

export default uploadProjectPageAsset;
