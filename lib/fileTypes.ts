/** The files people may attach. Supabase refuses other types too. */
const types: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
};

export const acceptedFiles = Object.keys(types).map((ext) => `.${ext}`).join(",");

/** The type of a file by its name, or undefined when it may not be attached. */
export const fileType = (name: string): string | undefined => {
  const ext = /\.([a-z]+)$/i.exec(name)?.[1].toLowerCase();
  return ext && Object.hasOwn(types, ext) ? types[ext] : undefined;
};
