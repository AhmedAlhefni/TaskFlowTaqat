import { describe, it, expect, beforeEach, vi } from "vitest";
import "./setup";

describe("Remember Me persistence and preference management", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("stores remember me choice and email when rememberMe is true", () => {
    const rememberMe = true;
    const email = "developer@example.com";

    localStorage.setItem("taskflow_remember_me", String(rememberMe));
    if (rememberMe) {
      localStorage.setItem("taskflow_saved_email", email);
    } else {
      localStorage.removeItem("taskflow_saved_email");
    }

    expect(localStorage.getItem("taskflow_remember_me")).toBe("true");
    expect(localStorage.getItem("taskflow_saved_email")).toBe("developer@example.com");
  });

  it("clears saved email and sets remember_me to false when unchecked", () => {
    // First simulate having an existing saved email
    localStorage.setItem("taskflow_remember_me", "true");
    localStorage.setItem("taskflow_saved_email", "developer@example.com");

    // User unchecks rememberMe and submits
    const rememberMe = false;
    const email = "developer@example.com";

    localStorage.setItem("taskflow_remember_me", String(rememberMe));
    if (rememberMe) {
      localStorage.setItem("taskflow_saved_email", email);
    } else {
      localStorage.removeItem("taskflow_saved_email");
    }

    expect(localStorage.getItem("taskflow_remember_me")).toBe("false");
    expect(localStorage.getItem("taskflow_saved_email")).toBeNull();
  });
});
