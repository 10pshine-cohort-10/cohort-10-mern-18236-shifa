import { expect } from "chai";
import { NoteInput, parseNoteId, validateNoteInput } from "../../src/validators/noteValidator";
import { captureThrow, expectAppError } from "../helpers";

describe("noteValidator", () => {
  describe("validateNoteInput", () => {
    it("trims the title and keeps the content", () => {
      const result: NoteInput = validateNoteInput({ title: "  My note  ", content: "<p>Hi</p>" });
      expect(result).to.deep.equal({ title: "My note", content: "<p>Hi</p>" });
    });

    it("uses empty content when content is missing", () => {
      expect(validateNoteInput({ title: "Title" }).content).to.equal("");
    });

    it("rejects a missing title", () => {
      expectAppError(captureThrow(() => validateNoteInput({ content: "x" })), 400, "Title is required");
    });

    it("rejects a title that is only spaces", () => {
      expectAppError(captureThrow(() => validateNoteInput({ title: "   " })), 400);
    });

    it("rejects a title longer than 255 characters", () => {
      expectAppError(captureThrow(() => validateNoteInput({ title: "a".repeat(256) })), 400);
    });

    it("rejects content that is not a string", () => {
      expectAppError(
        captureThrow(() => validateNoteInput({ title: "Title", content: 42 })),
        400,
        "Content must be a string"
      );
    });

    it("rejects content longer than 50000 characters", () => {
      expectAppError(captureThrow(() => validateNoteInput({ title: "Title", content: "a".repeat(50001) })), 400);
    });

    it("rejects a NUL character in the title", () => {
      expectAppError(
        captureThrow(() => validateNoteInput({ title: "A\u0000B" })),
        400,
        "Title contains invalid characters"
      );
    });

    it("rejects a NUL character in the content", () => {
      expectAppError(
        captureThrow(() => validateNoteInput({ title: "Title", content: "a\u0000b" })),
        400,
        "Content contains invalid characters"
      );
    });
  });

  describe("parseNoteId", () => {
    it("returns a positive integer id", () => {
      expect(parseNoteId("42")).to.equal(42);
    });

    for (const badId of ["0", "-1", "abc", "1.5", "007", "99999999999"]) {
      it(`rejects "${badId}"`, () => {
        expectAppError(captureThrow(() => parseNoteId(badId)), 400, "Note id must be a positive integer");
      });
    }
  });
});
