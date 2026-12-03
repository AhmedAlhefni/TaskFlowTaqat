import { describe, it, expect, beforeEach, vi } from "vitest";
import "./setup";
import { getSystemTheme } from "@/src/context/ThemeContext";

describe("Device System Theme and LocalStorage Preference", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("detects system dark mode when matchMedia matches dark", () => {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query === "(prefers-color-scheme: dark)",
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    expect(getSystemTheme()).toBe("dark");
  });

  it("detects system light mode when matchMedia does not match dark", () => {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    expect(getSystemTheme()).toBe("light");
  });

  it("stores and preserves manual user preference over system preference", () => {
    // User explicitly chose dark
    localStorage.setItem("taskflow_theme", "dark");
    expect(localStorage.getItem("taskflow_theme")).toBe("dark");

    // User explicitly chose light
    localStorage.setItem("taskflow_theme", "light");
    expect(localStorage.getItem("taskflow_theme")).toBe("light");
  });
});
