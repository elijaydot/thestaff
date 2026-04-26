import { platform } from "@/lib/platform";

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || "");
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      if (!base64) {
        reject(new Error("Unable to convert file"));
        return;
      }
      resolve(base64);
    };
    reader.onerror = () => reject(reader.error || new Error("File read failed"));
    reader.readAsDataURL(blob);
  });
}

export async function saveBlobFile(
  blob: Blob,
  fileName: string,
  options?: { dialogTitle?: string; title?: string; mimeType?: string },
): Promise<void> {
  if (platform.isNative && platform.isPluginAvailable("Filesystem")) {
    const { Filesystem, Directory } = await import("@capacitor/filesystem");

    const extension = fileName.includes(".") ? fileName.split(".").pop() : "bin";
    const safeFileName = `${Date.now()}-${fileName.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
    const base64 = await blobToBase64(blob);
    const writeResult = await Filesystem.writeFile({
      path: `exports/${safeFileName}`,
      data: base64,
      directory: Directory.Cache,
      recursive: true,
    });

    if (platform.isPluginAvailable("Share")) {
      const { Share } = await import("@capacitor/share");
      await Share.share({
        title: options?.title || "Export",
        text: "",
        files: [writeResult.uri],
        dialogTitle: options?.dialogTitle || "Save or share",
      });
      return;
    }

    throw new Error(`File saved but no share plugin available (.${extension})`);
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
