import { describe, expect, it } from "vitest";
import {
  clampToKenyaBounds,
  isWithinKenyaBounds,
  KENYA_BOUNDS,
} from "./kenyaBounds";

describe("approximate Kenya map bounds", () => {
  it("accepts points inside the configured rectangle and rejects points outside", () => {
    expect(isWithinKenyaBounds(-1.286389, 36.817223)).toBe(true);
    expect(isWithinKenyaBounds(KENYA_BOUNDS[0][0], KENYA_BOUNDS[0][1])).toBe(true);
    expect(isWithinKenyaBounds(5.21, 42)).toBe(false);
    expect(isWithinKenyaBounds(0, 42.01)).toBe(false);
  });

  it("clamps dragged marker coordinates to the selection bounds", () => {
    expect(clampToKenyaBounds(-5, 43)).toEqual({ latitude: -4.7, longitude: 42 });
  });
});