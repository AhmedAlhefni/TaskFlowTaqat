import { describe, it, expect, vi } from "vitest";
import "./setup";
import React from "react";
import { renderToString } from "react-dom/server";
import { NotificationBell } from "@/src/components/notifications/NotificationBell";
import { LanguageProvider } from "@/src/context/LanguageContext";
import { ThemeProvider } from "@/src/context/ThemeContext";
import { Project, UserProfile } from "@/src/types";

const mockUser: UserProfile = {
  uid: "user-123",
  displayName: "أحمد علي",
  email: "ahmed@example.com",
  createdAt: new Date().toISOString(),
};

const mockProject: Project = {
  id: "proj-1",
  name: "TaskFlow Mobile App",
  description: "Mobile App Project",
  ownerId: "owner-999",
  memberIds: ["owner-999", "user-123"],
  members: {
    "owner-999": { email: "owner@example.com", displayName: "Sarah Connor" },
    "user-123": { email: "ahmed@example.com", displayName: "أحمد علي" },
  },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  version: 1,
};

vi.mock("@/src/context/AuthContext", () => ({
  useAuth: () => ({
    currentUser: { uid: "user-123", email: "ahmed@example.com" },
    userProfile: mockUser,
    loading: false,
    loginWithEmail: vi.fn(),
    registerWithEmail: vi.fn(),
    loginWithGoogle: vi.fn(),
    logout: vi.fn(),
    sendPasswordReset: vi.fn(),
  }),
}));

describe("NotificationBell Component", () => {
  it("renders notification bell button with aria attributes", () => {
    const html = renderToString(
      <LanguageProvider>
        <ThemeProvider>
          <NotificationBell projects={[mockProject]} allTasksMap={{}} />
        </ThemeProvider>
      </LanguageProvider>
    );

    expect(html).toContain("aria-label");
  });
});
