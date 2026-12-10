import { describe, expect, it } from "vitest";

import { describeRatingStatus, parseRatingInput } from "@/lib/ratings/validation";

describe("parseRatingInput", () => {
  it("accepts a full rating and trims the comment", () => {
    const result = parseRatingInput({
      stars: 5,
      tagCodes: ["on_time", "great_quality"],
      comment: "  Lovely work  ",
    });
    expect(result).toEqual({
      ok: true,
      value: { stars: 5, tagCodes: ["on_time", "great_quality"], comment: "Lovely work" },
    });
  });

  it("treats a blank comment as none", () => {
    const result = parseRatingInput({ stars: 3, tagCodes: [], comment: "   " });
    expect(result.ok && result.value.comment).toBe(null);
  });

  it.each([0, 6, 2.5, Number.NaN, "5"])("refuses %s stars", (stars) => {
    expect(parseRatingInput({ stars, tagCodes: [], comment: null }).ok).toBe(false);
  });

  it("refuses a fourth tag but collapses duplicates first", () => {
    expect(
      parseRatingInput({ stars: 4, tagCodes: ["a_a", "b_b", "c_c", "d_d"], comment: null }).ok,
    ).toBe(false);
    expect(
      parseRatingInput({ stars: 4, tagCodes: ["a_a", "a_a", "b_b", "c_c"], comment: null }).ok,
    ).toBe(true);
  });

  it("refuses a tag code that is not a code", () => {
    expect(parseRatingInput({ stars: 4, tagCodes: ["DROP TABLE"], comment: null }).ok).toBe(false);
  });

  it("refuses a comment over 500 characters", () => {
    expect(parseRatingInput({ stars: 4, tagCodes: [], comment: "x".repeat(501) }).ok).toBe(false);
  });
});

describe("describeRatingStatus", () => {
  it("is silent on success and speaks for every refusal", () => {
    expect(describeRatingStatus("rated")).toBe(null);
    for (const status of ["already_rated", "window_closed", "not_rateable", "forbidden", "weird"]) {
      expect(describeRatingStatus(status)).toEqual(expect.any(String));
    }
  });
});
