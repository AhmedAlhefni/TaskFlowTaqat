import { AppNotification, Activity, Project, Task, UserProfile } from "@/src/types";

const READ_KEY_PREFIX = "taskflow_read_notifications_";
const DISMISSED_KEY_PREFIX = "taskflow_dismissed_notifications_";

const getStorage = () => {
  try {
    if (typeof window !== "undefined" && window.localStorage) return window.localStorage;
    if (typeof globalThis !== "undefined" && (globalThis as any).localStorage) return (globalThis as any).localStorage;
  } catch {
    return null;
  }
  return null;
};

const dispatchChange = () => {
  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
    try {
      window.dispatchEvent(new CustomEvent("taskflow_notifications_changed"));
    } catch {
      // ignore in tests/ssr
    }
  }
};

export const getReadNotificationIds = (userId: string): Set<string> => {
  try {
    const storage = getStorage();
    const raw = storage ? storage.getItem(`${READ_KEY_PREFIX}${userId}`) : null;
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
};

export const markNotificationAsRead = (userId: string, notificationId: string): void => {
  try {
    const set = getReadNotificationIds(userId);
    set.add(notificationId);
    const storage = getStorage();
    if (storage) {
      storage.setItem(`${READ_KEY_PREFIX}${userId}`, JSON.stringify([...set]));
    }
    dispatchChange();
  } catch (err) {
    console.warn("Failed to mark notification as read:", err);
  }
};

export const markAllNotificationsAsRead = (userId: string, notificationIds: string[]): void => {
  try {
    const set = getReadNotificationIds(userId);
    notificationIds.forEach((id) => set.add(id));
    const storage = getStorage();
    if (storage) {
      storage.setItem(`${READ_KEY_PREFIX}${userId}`, JSON.stringify([...set]));
    }
    dispatchChange();
  } catch (err) {
    console.warn("Failed to mark all notifications as read:", err);
  }
};

export const getDismissedNotificationIds = (userId: string): Set<string> => {
  try {
    const storage = getStorage();
    const raw = storage ? storage.getItem(`${DISMISSED_KEY_PREFIX}${userId}`) : null;
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
};

export const dismissNotification = (userId: string, notificationId: string): void => {
  try {
    const set = getDismissedNotificationIds(userId);
    set.add(notificationId);
    const storage = getStorage();
    if (storage) {
      storage.setItem(`${DISMISSED_KEY_PREFIX}${userId}`, JSON.stringify([...set]));
    }
    dispatchChange();
  } catch (err) {
    console.warn("Failed to dismiss notification:", err);
  }
};

export const clearAllNotifications = (userId: string, notificationIds: string[]): void => {
  try {
    const set = getDismissedNotificationIds(userId);
    notificationIds.forEach((id) => set.add(id));
    const storage = getStorage();
    if (storage) {
      storage.setItem(`${DISMISSED_KEY_PREFIX}${userId}`, JSON.stringify([...set]));
    }
    dispatchChange();
  } catch (err) {
    console.warn("Failed to clear all notifications:", err);
  }
};

const normalizeTimestamp = (ts: any): string => {
  if (!ts) return new Date().toISOString();
  if (typeof ts === "string") return ts;
  if (typeof ts.toDate === "function") {
    try {
      return ts.toDate().toISOString();
    } catch {
      return new Date().toISOString();
    }
  }
  if (typeof ts.seconds === "number") {
    return new Date(ts.seconds * 1000).toISOString();
  }
  return new Date().toISOString();
};

export const formatRelativeTime = (isoString: string, lang: "ar" | "en"): string => {
  try {
    const date = new Date(isoString);
    const now = new Date();
    const diffSec = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 1000));

    if (diffSec < 60) {
      return lang === "ar" ? "الآن" : "Just now";
    }

    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) {
      return lang === "ar" ? `منذ ${diffMin} دقيقة` : `${diffMin}m ago`;
    }

    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) {
      return lang === "ar" ? `منذ ${diffHours} ساعة` : `${diffHours}h ago`;
    }

    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 30) {
      return lang === "ar" ? `منذ ${diffDays} يوم` : `${diffDays}d ago`;
    }

    return date.toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US", {
      month: "short",
      day: "numeric",
    });
  } catch {
    return lang === "ar" ? "الآن" : "Just now";
  }
};

export const purgeProjectNotifications = (projectId: string, userId?: string): void => {
  try {
    const storage = getStorage();
    if (!storage || !userId) return;

    // Clean read notifications referencing deleted project
    const readKey = `${READ_KEY_PREFIX}${userId}`;
    const rawRead = storage.getItem(readKey);
    if (rawRead) {
      const readSet: string[] = JSON.parse(rawRead);
      const filtered = readSet.filter((id) => !id.includes(projectId));
      storage.setItem(readKey, JSON.stringify(filtered));
    }

    // Clean dismissed notifications referencing deleted project
    const dismissedKey = `${DISMISSED_KEY_PREFIX}${userId}`;
    const rawDismissed = storage.getItem(dismissedKey);
    if (rawDismissed) {
      const dismissedSet: string[] = JSON.parse(rawDismissed);
      const filtered = dismissedSet.filter((id) => !id.includes(projectId));
      storage.setItem(dismissedKey, JSON.stringify(filtered));
    }

    dispatchChange();
  } catch (err) {
    console.warn("Failed to purge project notifications:", err);
  }
};

/**
 * Deterministically synthesizes notifications from the workspace's loaded projects,
 * tasks, and activities, filtered by the current user's participation.
 * Strictly ignores any orphan tasks/activities belonging to deleted projects.
 */
export const aggregateNotifications = (
  projects: Project[],
  allTasksMap: Record<string, Task[]>,
  activitiesMap: Record<string, Activity[]>,
  currentUser: UserProfile
): AppNotification[] => {
  if (!currentUser) return [];

  const readIds = getReadNotificationIds(currentUser.uid);
  const dismissedIds = getDismissedNotificationIds(currentUser.uid);
  const notifications: AppNotification[] = [];
  const seenIds = new Set<string>();

  const projectMap = new Map<string, Project>();
  projects.forEach((p) => projectMap.set(p.id, p));

  // 1. Invitations: where currentUser is a member but NOT the owner
  projects.forEach((proj) => {
    if (proj.ownerId !== currentUser.uid && proj.memberIds.includes(currentUser.uid)) {
      const id = `invitation_${proj.id}_${currentUser.uid}`;
      if (!dismissedIds.has(id) && !seenIds.has(id)) {
        seenIds.add(id);
        const ownerInfo = proj.members?.[proj.ownerId];
        const ownerName = ownerInfo?.displayName || ownerInfo?.email?.split("@")[0] || "Owner";

        notifications.push({
          id,
          type: "invitation",
          projectId: proj.id,
          projectName: proj.name,
          actorUid: proj.ownerId,
          actorName: ownerName,
          targetUid: currentUser.uid,
          targetName: currentUser.displayName,
          createdAt: normalizeTimestamp(proj.updatedAt || proj.createdAt),
          isRead: readIds.has(id),
        });
      }
    }
  });

  // 2. Task Assignments: tasks assigned to currentUser created by another member
  Object.entries(allTasksMap).forEach(([projectId, tasks]) => {
    const proj = projectMap.get(projectId);
    // Strict guard: if the project is deleted or does not exist, do not generate notifications!
    if (!proj) return;
    const projectName = proj.name;

    tasks.forEach((task) => {
      if (task.assigneeId === currentUser.uid && task.createdBy && task.createdBy !== currentUser.uid) {
        const id = `assign_${task.id}_${currentUser.uid}`;
        if (!dismissedIds.has(id) && !seenIds.has(id)) {
          seenIds.add(id);
          notifications.push({
            id,
            type: "task_assigned",
            projectId,
            projectName,
            actorUid: task.createdBy,
            actorName: task.creatorName || "Project Manager",
            taskId: task.id,
            taskTitle: task.title,
            status: task.status,
            createdAt: normalizeTimestamp(task.createdAt),
            isRead: readIds.has(id),
          });
        }
      }
    });
  });

  // 3. Project Activities: other members' actions in user's projects
  Object.entries(activitiesMap).forEach(([projectId, acts]) => {
    const proj = projectMap.get(projectId);
    // Strict guard: if the project is deleted or does not exist, do not generate notifications!
    if (!proj) return;
    const projectName = proj.name;

    acts.forEach((act) => {
      // Don't notify user about their own actions
      if (act.actorUid === currentUser.uid) return;

      const id = `act_${act.id}`;
      if (dismissedIds.has(id) || seenIds.has(id)) return;

      let type: AppNotification["type"] | null = null;
      let taskTitle: string | undefined = act.metadata?.taskTitle;
      let status = act.metadata?.newStatus;

      if (act.action === "member_added") {
        if (act.entityId === currentUser.uid) {
          // Already handled as invitation
          return;
        }
        type = "member_joined";
      } else if (act.action === "task_status_changed") {
        type = "task_status";
      } else if (act.action === "task_created") {
        type = "task_created";
      } else if (act.action === "project_updated") {
        type = "project_update";
      }

      if (type) {
        seenIds.add(id);
        notifications.push({
          id,
          type,
          projectId,
          projectName,
          actorUid: act.actorUid,
          actorName: act.actorName || "Member",
          targetUid: act.entityId,
          targetName: act.metadata?.memberName,
          taskId: act.entityType === "task" ? act.entityId : undefined,
          taskTitle,
          status,
          createdAt: normalizeTimestamp(act.createdAt),
          isRead: readIds.has(id),
          metadata: act.metadata,
        });
      }
    });
  });

  // Sort descending: newest notification first
  return notifications.sort((a, b) => {
    const timeA = new Date(a.createdAt).getTime();
    const timeB = new Date(b.createdAt).getTime();
    return timeB - timeA;
  });
};
