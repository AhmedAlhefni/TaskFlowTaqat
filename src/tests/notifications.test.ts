import { describe, it, expect, beforeEach } from "vitest";
import "./setup";
import {
  aggregateNotifications,
  formatRelativeTime,
  getReadNotificationIds,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  dismissNotification,
  clearAllNotifications,
} from "@/src/services/notificationService";
import { Project, Task, Activity, UserProfile } from "@/src/types";

describe("Notifications Service", () => {
  const mockUser: UserProfile = {
    uid: "user-123",
    displayName: "أحمد علي",
    email: "ahmed@example.com",
    createdAt: new Date().toISOString(),
  };

  const mockOwner: UserProfile = {
    uid: "owner-456",
    displayName: "John Smith",
    email: "john@example.com",
    createdAt: new Date().toISOString(),
  };

  const mockProject: Project = {
    id: "proj-1",
    name: "Marketing & Growth",
    description: "Q3 Project",
    ownerId: mockOwner.uid,
    memberIds: [mockOwner.uid, mockUser.uid],
    members: {
      [mockOwner.uid]: { email: mockOwner.email, displayName: mockOwner.displayName },
      [mockUser.uid]: { email: mockUser.email, displayName: mockUser.displayName },
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    version: 1,
  };

  beforeEach(() => {
    localStorage.clear();
  });

  it("synthesizes an invitation notification when user is invited by a project owner", () => {
    const notifs = aggregateNotifications([mockProject], {}, {}, mockUser);
    expect(notifs.length).toBeGreaterThanOrEqual(1);

    const invite = notifs.find((n) => n.type === "invitation");
    expect(invite).toBeDefined();
    expect(invite?.projectName).toBe("Marketing & Growth");
    expect(invite?.actorName).toBe("John Smith");
    expect(invite?.isRead).toBe(false);
  });

  it("does not synthesize an invitation notification if the user is the project owner", () => {
    const ownedProject: Project = {
      ...mockProject,
      id: "proj-owned",
      ownerId: mockUser.uid,
    };
    const notifs = aggregateNotifications([ownedProject], {}, {}, mockUser);
    const invite = notifs.find((n) => n.projectId === "proj-owned" && n.type === "invitation");
    expect(invite).toBeUndefined();
  });

  it("synthesizes a task assignment notification when another member assigns a task to the user", () => {
    const task: Task = {
      id: "task-1",
      projectId: mockProject.id,
      title: "Write Documentation",
      description: "Desc",
      status: "todo",
      priority: "high",
      assigneeId: mockUser.uid,
      assigneeName: mockUser.displayName,
      createdBy: mockOwner.uid,
      creatorName: mockOwner.displayName,
      dueDate: "2026-11-15",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: 1,
    };

    const notifs = aggregateNotifications([mockProject], { [mockProject.id]: [task] }, {}, mockUser);
    const assignmentNotif = notifs.find((n) => n.type === "task_assigned");
    expect(assignmentNotif).toBeDefined();
    expect(assignmentNotif?.taskTitle).toBe("Write Documentation");
    expect(assignmentNotif?.actorName).toBe("John Smith");
  });

  it("ignores user's own actions in project activities", () => {
    const ownActivity: Activity = {
      id: "act-own",
      projectId: mockProject.id,
      actorUid: mockUser.uid,
      actorName: mockUser.displayName,
      action: "task_created",
      entityType: "task",
      entityId: "task-x",
      summary: "Created task",
      createdAt: new Date().toISOString(),
    };

    const notifs = aggregateNotifications(
      [mockProject],
      {},
      { [mockProject.id]: [ownActivity] },
      mockUser
    );
    const actNotif = notifs.find((n) => n.id === "act_act-own");
    expect(actNotif).toBeUndefined();
  });

  it("includes other members' project activities as notifications", () => {
    const otherActivity: Activity = {
      id: "act-other",
      projectId: mockProject.id,
      actorUid: mockOwner.uid,
      actorName: mockOwner.displayName,
      action: "task_status_changed",
      entityType: "task",
      entityId: "task-y",
      summary: "Moved task to in_progress",
      metadata: { taskTitle: "Design Banner", newStatus: "in_progress" },
      createdAt: new Date().toISOString(),
    };

    const notifs = aggregateNotifications(
      [mockProject],
      {},
      { [mockProject.id]: [otherActivity] },
      mockUser
    );
    const actNotif = notifs.find((n) => n.id === "act_act-other");
    expect(actNotif).toBeDefined();
    expect(actNotif?.type).toBe("task_status");
    expect(actNotif?.taskTitle).toBe("Design Banner");
  });

  it("persists read and dismissed status in localStorage", () => {
    const notifId = `invitation_${mockProject.id}_${mockUser.uid}`;

    expect(getReadNotificationIds(mockUser.uid).has(notifId)).toBe(false);
    markNotificationAsRead(mockUser.uid, notifId);
    expect(getReadNotificationIds(mockUser.uid).has(notifId)).toBe(true);

    let notifs = aggregateNotifications([mockProject], {}, {}, mockUser);
    expect(notifs.find((n) => n.id === notifId)?.isRead).toBe(true);

    // Test mark all as read
    markAllNotificationsAsRead(mockUser.uid, ["notif-a", "notif-b"]);
    expect(getReadNotificationIds(mockUser.uid).has("notif-a")).toBe(true);
    expect(getReadNotificationIds(mockUser.uid).has("notif-b")).toBe(true);

    // Test dismissal
    dismissNotification(mockUser.uid, notifId);
    notifs = aggregateNotifications([mockProject], {}, {}, mockUser);
    expect(notifs.find((n) => n.id === notifId)).toBeUndefined();
  });

  it("formats relative timestamps accurately in both Arabic and English", () => {
    const now = new Date().toISOString();
    expect(formatRelativeTime(now, "ar")).toBe("الآن");
    expect(formatRelativeTime(now, "en")).toBe("Just now");

    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    expect(formatRelativeTime(fiveMinAgo, "ar")).toContain("5");
    expect(formatRelativeTime(fiveMinAgo, "en")).toBe("5m ago");

    const twoHoursAgo = new Date(Date.now() - 2 * 3600 * 1000).toISOString();
    expect(formatRelativeTime(twoHoursAgo, "ar")).toContain("2");
    expect(formatRelativeTime(twoHoursAgo, "en")).toBe("2h ago");
  });
});
