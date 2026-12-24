import { describe, expect, it } from "vitest";
import en from "@/translations/en.json";
import pt from "@/translations/pt.json";
import { fill } from "./plural";

describe("fill", () => {
  const text = "{{n}} {{n|treino|treinos}} de {{name}}";

  it("picks the word for one and for many", () => {
    expect(fill(text, { n: 1, name: "Ana" })).toBe("1 treino de Ana");
    expect(fill(text, { n: 0, name: "Ana" })).toBe("0 treinos de Ana");
    expect(fill(text, { n: 12, name: "Ana" })).toBe("12 treinos de Ana");
  });

  it("leaves what it was not given", () => expect(fill(text, { n: 2 })).toBe("2 treinos de {{name}}"));

  it("puts a value in as it is, even one that looks like a pattern", () =>
    expect(fill("{{name}}", { name: "$& run" })).toBe("$& run"));

  it("no text has a plural in brackets", () => {
    const bad = /\p{L}\((?:s|es|ões|ns|is|m|ram)\)/u;
    expect([JSON.stringify(en), JSON.stringify(pt)].map((all) => bad.exec(all)?.[0])).toEqual([undefined, undefined]);
  });
});
