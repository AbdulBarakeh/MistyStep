import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

export async function chooseJsonFile(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    copyToCacheDirectory: true,
    type: "application/json",
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  return new File(asset.uri).text();
}

export async function shareJsonFile(contents: string, fileName: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("File sharing is not available on this device.");
  }
  const file = new File(Paths.cache, fileName);
  file.create({ intermediates: true, overwrite: true });
  await file.write(contents);
  await Sharing.shareAsync(file.uri, {
    dialogTitle: "Export MistyStep data",
    mimeType: "application/json",
    UTI: "public.json",
  });
}
