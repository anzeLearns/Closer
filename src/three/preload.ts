// The manifest stores filenames relative to public/models.
export function modelUrl(file: string): string {
  return `${import.meta.env.BASE_URL}models/${file}`;
}
