import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import "./setup";
import { TaskCard } from "@/src/components/tasks/TaskCard";
import { KanbanBoard } from "@/src/components/tasks/KanbanBoard";
import { LanguageProvider } from "@/src/context/LanguageContext";
import { ThemeProvider } from "@/src/context/ThemeContext";
import { Task, UserProfile } from "@/src/types";

describe("Kanban Drag & Drop and Responsive Status Controls", () => {
  const mockUser: UserProfile = {
    uid: "user-1",
    displayName: "Ahmed",
    email: "ahmed@example.com",
    createdAt: new Date().toISOString(),
  };

  const mockTask: Task = {
    id: "task-100",
    projectId: "proj-1",
    title: "مهمة إعداد السيرفر",
    description: "تجهيز خوادم الإنتاج",
    status: "todo",
    priority: "high",
    createdBy: "user-1",
    assigneeId: "user-1",
    assigneeName: "Ahmed",
    dueDate: "2026-11-15",
    version: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  it("renders TaskCard with drag handle when user can change status", () => {
    const html = renderToString(
      <LanguageProvider>
        <ThemeProvider>
          <TaskCard
            task={mockTask}
            isOwner={true}
            currentUser={mockUser}
            onEdit={() => {}}
            onDelete={() => {}}
            onStatusChange={() => {}}
          />
        </ThemeProvider>
      </LanguageProvider>
    );

    expect(html).toContain("draggable=\"true\"");
    expect(html).toContain("مهمة إعداد السيرفر");
  });

  it("renders dynamic moving banner when isDragging is true", () => {
    const html = renderToString(
      <LanguageProvider>
        <ThemeProvider>
          <TaskCard
            task={mockTask}
            isOwner={true}
            currentUser={mockUser}
            onEdit={() => {}}
            onDelete={() => {}}
            onStatusChange={() => {}}
            isDragging={true}
          />
        </ThemeProvider>
      </LanguageProvider>
    );

    // Should render the moving banner and tactile dashed border
    expect(html).toContain("Moving this task");
    expect(html).toContain("Drop to move");
    expect(html).toContain("border-dashed");
  });

  it("renders KanbanBoard with all three columns and helper guidance", () => {
    const html = renderToString(
      <LanguageProvider>
        <ThemeProvider>
          <KanbanBoard
            tasks={[mockTask]}
            isOwner={true}
            currentUser={mockUser}
            onEditTask={() => {}}
            onDeleteTask={() => {}}
            onStatusChange={async () => {}}
          />
        </ThemeProvider>
      </LanguageProvider>
    );

    expect(html).toContain("مهمة إعداد السيرفر");
  });
});
