import {
  hasNoteErrors,
  MAX_CONTENT_LENGTH,
  MAX_TITLE_LENGTH,
  normalizeContent,
  validateNoteForm,
} from "./noteValidation";
import type { NoteFormErrors } from "./noteValidation";

describe("normalizeContent", () => {
  it("treats an empty editor (<p></p>) as empty content", () => {
    expect(normalizeContent("<p></p>")).toBe("");
    expect(normalizeContent("  <p> </p><p></p> ")).toBe("");
  });

  it("keeps real content", () => {
    expect(normalizeContent("<p>Hi</p>")).toBe("<p>Hi</p>");
  });
});

describe("validateNoteForm", () => {
  it("accepts a valid note", () => {
    const errors: NoteFormErrors = validateNoteForm({ title: "Title", content: "<p>Hi</p>" });
    expect(errors).toEqual({});
    expect(hasNoteErrors(errors)).toBe(false);
  });

  it("rejects an empty title", () => {
    expect(validateNoteForm({ title: "   ", content: "" }).title).toBe(
      `Title must be between 1 and ${MAX_TITLE_LENGTH} characters`
    );
  });

  it("rejects a title over the limit", () => {
    expect(validateNoteForm({ title: "a".repeat(MAX_TITLE_LENGTH + 1), content: "" }).title).toBeDefined();
  });

  it("rejects content over the limit", () => {
    const errors: NoteFormErrors = validateNoteForm({ title: "T", content: "a".repeat(MAX_CONTENT_LENGTH + 1) });
    expect(errors.content).toMatch(/Content is too long/);
    expect(hasNoteErrors(errors)).toBe(true);
  });

  it("rejects NUL characters", () => {
    const errors: NoteFormErrors = validateNoteForm({ title: "A\u0000B", content: "x\u0000y" });
    expect(errors.title).toBe("Title contains invalid characters");
    expect(errors.content).toBe("Content contains invalid characters");
  });
});
