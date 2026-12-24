import { describe, expect, it } from "vitest";
import { splitMentions } from "./mentions";

describe("splitMentions", () => {
  it("marks only the known names", () => {
    expect(splitMentions("Oi @Ana e @Rui!", [{ name: "Ana" }])).toEqual([
      { text: "Oi ", mention: false },
      { text: "@Ana", mention: true },
      { text: " e @Rui!", mention: false },
    ]);
  });

  it("prefers the longest name", () => {
    expect(splitMentions("@Ana Beatriz", [{ name: "Ana" }, { name: "Ana Beatriz" }])).toEqual([{ text: "@Ana Beatriz", mention: true }]);
  });

  it("keeps the whole text, special characters included", () => {
    const text = "a\n@J. (Jo) b ";
    const parts = splitMentions(text, [{ name: "J. (Jo)" }]);
    expect(parts.map((p) => p.text).join("")).toBe(text);
    expect(parts[1]).toEqual({ text: "@J. (Jo)", mention: true });
  });

  it("without mentions gives the text as it is", () => {
    expect(splitMentions("@Ana", [])).toEqual([{ text: "@Ana", mention: false }]);
    expect(splitMentions("", [])).toEqual([]);
  });
});
