import { formatUpdatedAt, toPlainTextPreview } from "./notePreview";

describe("toPlainTextPreview", () => {
  it("removes HTML tags and keeps the text", () => {
    expect(toPlainTextPreview("<p>Milk, <b>eggs</b> and bread</p>")).toBe("Milk, eggs and bread");
  });

  it("decodes simple entities", () => {
    expect(toPlainTextPreview("<p>Salt &amp; pepper &lt;3</p>")).toBe("Salt & pepper <3");
  });

  it("keeps a space between lines, paragraphs and list items", () => {
    // The same HTML shape the Tiptap editor produces.
    const html: string = "<p>alpha<br>beta</p><p>one</p><ul><li><p>a</p></li><li><p>b</p></li></ul>";
    expect(toPlainTextPreview(html)).toBe("alpha beta one a b");
  });

  it("keeps inline formatting inside one word together", () => {
    expect(toPlainTextPreview("hel<strong>lo</strong>")).toBe("hello");
  });

  it("never returns script content", () => {
    expect(toPlainTextPreview("<script>alert(1)</script>Safe text")).toContain("Safe text");
  });

  it("shortens long text to 120 characters with an ellipsis", () => {
    const preview: string = toPlainTextPreview(`<p>${"a".repeat(200)}</p>`);
    expect(preview).toHaveLength(121);
    expect(preview.endsWith("…")).toBe(true);
  });
});

describe("formatUpdatedAt", () => {
  it("returns an empty string for an invalid date", () => {
    expect(formatUpdatedAt("not-a-date")).toBe("");
  });

  it("formats a valid date", () => {
    expect(formatUpdatedAt("2026-01-02T10:00:00.000Z")).not.toBe("");
  });
});
