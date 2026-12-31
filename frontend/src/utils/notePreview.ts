const MAX_PREVIEW_LENGTH: number = 120;

export const toPlainTextPreview = (content: string): string => {
  let text: string;
  try {
    const spaced: string = content.replace(/<br\s*\/?>|<\/(p|div|li|h[1-6]|blockquote)>/gi, "$& ");
    const parsed: Document = new DOMParser().parseFromString(spaced, "text/html");
    text = parsed.body.textContent ?? "";
  } catch {
      text = content.replace(/<[^<>]*>/g, " ");
  }
  const compact: string = text.replace(/\s+/g, " ").trim();
  if (compact.length <= MAX_PREVIEW_LENGTH) {
    return compact;
  }
  return `${compact.slice(0, MAX_PREVIEW_LENGTH).trimEnd()}…`;
};

export const formatUpdatedAt = (isoDate: string): string => {
  const date: Date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
};