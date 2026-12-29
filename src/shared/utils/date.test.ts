import { describe, expect, it } from "vitest";
import { addDays, today } from "./date";

describe("today (Asia/Dhaka, UTC+6)", () => {
  it("is still the old day just before Dhaka midnight", () => {
    expect(today(new Date("2026-03-09T17:59:59.999Z"))).toBe("2026-03-09");
  });

  it("is the new day at Dhaka midnight, while UTC is still on the old one", () => {
    expect(today(new Date("2026-03-09T18:00:00.000Z"))).toBe("2026-03-10");
  });

  it("crosses the year at Dhaka midnight", () => {
    expect(today(new Date("2026-12-31T18:00:00.000Z"))).toBe("2027-01-01");
  });
});

describe("addDays", () => {
  it.each([
    ["2026-03-10", 0, "2026-03-10"],
    ["2026-01-31", 1, "2026-02-01"],
    ["2026-12-31", 1, "2027-01-01"],
    ["2028-02-28", 1, "2028-02-29"],
    ["2026-03-01", -1, "2026-02-28"],
    ["2026-03-10", 30, "2026-04-09"],
  ])("%s plus %i is %s", (date, days, expected) => {
    expect(addDays(date, days)).toBe(expected);
  });
});
