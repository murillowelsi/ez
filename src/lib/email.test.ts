import { describe, expect, it } from "vitest";
import { isEmail } from "./email";

describe("isEmail", () => {
  it.each(["ana@ez.test", " ana@ez.test ", "a.b+c@mail.example.com"])("accepts %s", (v) => expect(isEmail(v)).toBe(true));
  it.each(["", "e", "ana@", "@ez.test", "ana@ez", "ana@ez.", "a na@ez.test", "a@b@ez.test"])("rejects %s", (v) => expect(isEmail(v)).toBe(false));
});
