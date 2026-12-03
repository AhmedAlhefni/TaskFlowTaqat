import { describe, it, expect } from "vitest";
import { getTimeBasedGreeting } from "@/src/lib/dateUtils";

describe("getTimeBasedGreeting", () => {
  it("returns صباح الخير in the morning (hour < 12) for Arabic", () => {
    const morningDate = new Date("2026-11-02T08:30:00");
    expect(getTimeBasedGreeting("ar", morningDate)).toBe("صباح الخير 👋");
  });

  it("returns Good morning in the morning (hour < 12) for English", () => {
    const morningDate = new Date("2026-11-02T09:15:00");
    expect(getTimeBasedGreeting("en", morningDate)).toBe("Good morning 👋");
  });

  it("returns مساء الخير in the afternoon (12 <= hour < 18) for Arabic", () => {
    const afternoonDate = new Date("2026-11-02T14:00:00");
    expect(getTimeBasedGreeting("ar", afternoonDate)).toBe("مساء الخير 👋");
  });

  it("returns Good afternoon in the afternoon (12 <= hour < 18) for English", () => {
    const afternoonDate = new Date("2026-11-02T15:30:00");
    expect(getTimeBasedGreeting("en", afternoonDate)).toBe("Good afternoon 👋");
  });

  it("returns مساء الخير in the evening (hour >= 18) for Arabic", () => {
    const eveningDate = new Date("2026-11-02T20:45:00");
    expect(getTimeBasedGreeting("ar", eveningDate)).toBe("مساء الخير 👋");
  });

  it("returns Good evening in the evening (hour >= 18) for English", () => {
    const eveningDate = new Date("2026-11-02T21:00:00");
    expect(getTimeBasedGreeting("en", eveningDate)).toBe("Good evening 👋");
  });

  it("defaults to Arabic and current time when parameters omitted", () => {
    const result = getTimeBasedGreeting();
    expect(result === "صباح الخير 👋" || result === "مساء الخير 👋").toBe(true);
  });
});
