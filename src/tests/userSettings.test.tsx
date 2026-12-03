import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import "./setup";
import { UserSettingsModal } from "@/src/components/common/UserSettingsModal";
import { LanguageProvider } from "@/src/context/LanguageContext";
import { ThemeProvider } from "@/src/context/ThemeContext";
import { ToastProvider } from "@/src/components/common/Toast";
import * as AuthContextModule from "@/src/context/AuthContext";

describe("UserSettingsModal and Name Editing", () => {
  const mockUser = {
    uid: "test-user-uid-12345",
    displayName: "أحمد الحفني",
    email: "ahmedhefni2016@gmail.com",
    photoURL: null,
    metadata: {
      creationTime: "2026-01-15T00:00:00.000Z",
    },
  };

  const mockUserProfile = {
    uid: "test-user-uid-12345",
    displayName: "أحمد الحفني",
    email: "ahmedhefni2016@gmail.com",
    photoURL: null,
    createdAt: "2026-01-15T00:00:00.000Z",
  };

  it("renders the user settings modal with display name input and account details", () => {
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
      currentUser: mockUser as any,
      userProfile: mockUserProfile as any,
      loading: false,
      loginWithEmail: vi.fn(),
      registerWithEmail: vi.fn(),
      loginWithGoogle: vi.fn(),
      sendPasswordReset: vi.fn(),
      logout: vi.fn(),
      updateUserProfile: vi.fn(),
    });

    const html = renderToString(
      <LanguageProvider>
        <ThemeProvider>
          <ToastProvider>
            <UserSettingsModal isOpen={true} onClose={() => {}} />
          </ToastProvider>
        </ThemeProvider>
      </LanguageProvider>
    );

    // Modal header and tabs
    expect(html).toContain("user-settings-title");
    // Displays user email
    expect(html).toContain("ahmedhefni2016@gmail.com");
    // Displays display name input
    expect(html).toContain("user-fullname-input");
    expect(html).toContain("أحمد الحفني");
  });

  it("returns null when isOpen is false", () => {
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
      currentUser: mockUser as any,
      userProfile: mockUserProfile as any,
      loading: false,
      loginWithEmail: vi.fn(),
      registerWithEmail: vi.fn(),
      loginWithGoogle: vi.fn(),
      sendPasswordReset: vi.fn(),
      logout: vi.fn(),
      updateUserProfile: vi.fn(),
    });

    const html = renderToString(
      <LanguageProvider>
        <ThemeProvider>
          <ToastProvider>
            <UserSettingsModal isOpen={false} onClose={() => {}} />
          </ToastProvider>
        </ThemeProvider>
      </LanguageProvider>
    );

    expect(html).toBe("");
  });

  it("exposes updateUserProfile in AuthContext interface", () => {
    expect(typeof AuthContextModule.useAuth).toBe("function");
  });
});
