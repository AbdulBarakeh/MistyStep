import * as DocumentPicker from "expo-document-picker";

export async function chooseJsonFile(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    copyToCacheDirectory: true,
    type: "application/json",
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (asset.file) return asset.file.text();
  if (asset.base64) return atob(asset.base64);
  throw new Error("The selected file could not be read.");
}

export async function shareJsonFile(contents: string, fileName: string): Promise<void> {
  const blob = new Blob([contents], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
  } finally {
    URL.revokeObjectURL(url);
  }
}
