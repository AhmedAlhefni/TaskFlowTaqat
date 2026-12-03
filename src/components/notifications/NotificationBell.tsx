import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Bell,
  CheckCheck,
  UserPlus,
  CheckSquare,
  Clock,
  PlusCircle,
  Users,
  FolderKanban,
  X,
  ExternalLink,
  Inbox,
} from "lucide-react";
import { useLanguage } from "@/src/context/LanguageContext";
import { useAuth } from "@/src/context/AuthContext";
import { Project, Task, Activity, AppNotification } from "@/src/types";
import {
  aggregateNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  dismissNotification,
  clearAllNotifications,
  formatRelativeTime,
} from "@/src/services/notificationService";
import { getProjectActivities } from "@/src/services/activityService";

interface NotificationBellProps {
  projects: Project[];
  allTasksMap: Record<string, Task[]>;
  onSelectProject?: (project: Project) => void;
}

export const NotificationBell: React.FC<NotificationBellProps> = ({
  projects,
  allTasksMap,
  onSelectProject,
}) => {
  const { userProfile } = useAuth();
  const { t, language, direction } = useLanguage();

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"all" | "unread" | "invitations">("all");
  const [activitiesMap, setActivitiesMap] = useState<Record<string, Activity[]>>({});
  const [changeTick, setChangeTick] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);

  // Fetch recent activities for active projects
  useEffect(() => {
    if (!userProfile || projects.length === 0) return;

    let isMounted = true;
    const fetchAllActivities = async () => {
      const map: Record<string, Activity[]> = {};
      await Promise.all(
        projects.slice(0, 10).map(async (p) => {
          try {
            const acts = await getProjectActivities(p.id, 15);
            if (isMounted) {
              map[p.id] = acts;
            }
          } catch {
            // non-blocking
          }
        })
      );
      if (isMounted) {
        setActivitiesMap(map);
      }
    };

    fetchAllActivities();

    return () => {
      isMounted = false;
    };
  }, [projects, userProfile?.uid, changeTick]);

  // Listen to local changes (e.g. notifications marked read or activities updated)
  useEffect(() => {
    const handleNotificationChange = () => {
      setChangeTick((prev) => prev + 1);
    };

    window.addEventListener("taskflow_notifications_changed", handleNotificationChange);
    window.addEventListener("taskflow_local_projects_change", handleNotificationChange);
    return () => {
      window.removeEventListener("taskflow_notifications_changed", handleNotificationChange);
      window.removeEventListener("taskflow_local_projects_change", handleNotificationChange);
    };
  }, []);

  // Close on outside click or Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  // Compute all notifications
  const allNotifications = useMemo(() => {
    if (!userProfile) return [];
    return aggregateNotifications(projects, allTasksMap, activitiesMap, userProfile);
  }, [projects, allTasksMap, activitiesMap, userProfile, changeTick]);

  const unreadCount = useMemo(() => {
    return allNotifications.filter((n) => !n.isRead).length;
  }, [allNotifications]);

  const invitationCount = useMemo(() => {
    return allNotifications.filter((n) => n.type === "invitation").length;
  }, [allNotifications]);

  // Filtered notifications by active tab
  const filteredNotifications = useMemo(() => {
    if (activeTab === "unread") {
      return allNotifications.filter((n) => !n.isRead);
    }
    if (activeTab === "invitations") {
      return allNotifications.filter((n) => n.type === "invitation");
    }
    return allNotifications;
  }, [allNotifications, activeTab]);

  const handleMarkAllRead = () => {
    if (!userProfile) return;
    const ids = allNotifications.map((n) => n.id);
    markAllNotificationsAsRead(userProfile.uid, ids);
  };

  const handleClearAll = () => {
    if (!userProfile) return;
    const ids = allNotifications.map((n) => n.id);
    clearAllNotifications(userProfile.uid, ids);
  };

  const handleNotificationClick = (notif: AppNotification) => {
    if (userProfile && !notif.isRead) {
      markNotificationAsRead(userProfile.uid, notif.id);
    }
    const targetProject = projects.find((p) => p.id === notif.projectId);
    if (targetProject && onSelectProject) {
      onSelectProject(targetProject);
      setIsOpen(false);
    }
  };

  const handleDismiss = (e: React.MouseEvent, notif: AppNotification) => {
    e.stopPropagation();
    if (!userProfile) return;
    dismissNotification(userProfile.uid, notif.id);
  };

  const renderIcon = (type: AppNotification["type"]) => {
    switch (type) {
      case "invitation":
        return (
          <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 ring-1 ring-indigo-200 dark:ring-indigo-900">
            <UserPlus className="w-4 h-4" />
          </div>
        );
      case "task_assigned":
        return (
          <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 ring-1 ring-amber-200 dark:ring-amber-900">
            <CheckSquare className="w-4 h-4" />
          </div>
        );
      case "task_status":
        return (
          <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 ring-1 ring-emerald-200 dark:ring-emerald-900">
            <Clock className="w-4 h-4" />
          </div>
        );
      case "task_created":
        return (
          <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 ring-1 ring-blue-200 dark:ring-blue-900">
            <PlusCircle className="w-4 h-4" />
          </div>
        );
      case "member_joined":
        return (
          <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/70 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 ring-1 ring-sky-200 dark:ring-sky-900">
            <Users className="w-4 h-4" />
          </div>
        );
      default:
        return (
          <div className="w-8 h-8 rounded-xl bg-violet-50 dark:bg-violet-950/70 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0 ring-1 ring-violet-200 dark:ring-violet-900">
            <FolderKanban className="w-4 h-4" />
          </div>
        );
    }
  };

  const renderNotificationMessage = (notif: AppNotification) => {
    switch (notif.type) {
      case "invitation":
        return language === "ar" ? (
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            <span>تمت دعوتك للمشروع </span>
            <bdi className="font-bold text-slate-900 dark:text-white">{notif.projectName}</bdi>
            <span> بواسطة </span>
            <bdi className="font-bold text-indigo-600 dark:text-indigo-400">{notif.actorName}</bdi>
          </p>
        ) : (
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            <span>You were invited to </span>
            <bdi className="font-bold text-slate-900 dark:text-white">{notif.projectName}</bdi>
            <span> by </span>
            <bdi className="font-bold text-indigo-600 dark:text-indigo-400">{notif.actorName}</bdi>
          </p>
        );

      case "task_assigned":
        return language === "ar" ? (
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            <span>قام </span>
            <bdi className="font-bold text-indigo-600 dark:text-indigo-400">{notif.actorName}</bdi>
            <span> بتعيين المهمة </span>
            <bdi className="font-bold text-slate-900 dark:text-white">{notif.taskTitle || "مهمة"}</bdi>
            <span> لك في </span>
            <bdi className="font-semibold text-slate-600 dark:text-slate-400">{notif.projectName}</bdi>
          </p>
        ) : (
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            <bdi className="font-bold text-indigo-600 dark:text-indigo-400">{notif.actorName}</bdi>
            <span> assigned task </span>
            <bdi className="font-bold text-slate-900 dark:text-white">{notif.taskTitle || "task"}</bdi>
            <span> to you in </span>
            <bdi className="font-semibold text-slate-600 dark:text-slate-400">{notif.projectName}</bdi>
          </p>
        );

      case "task_status":
        return language === "ar" ? (
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            <span>تم تحديث حالة </span>
            <bdi className="font-bold text-slate-900 dark:text-white">{notif.taskTitle || "المهمة"}</bdi>
            <span> في </span>
            <bdi className="font-semibold text-slate-600 dark:text-slate-400">{notif.projectName}</bdi>
            <span> بواسطة </span>
            <bdi className="font-semibold text-indigo-600 dark:text-indigo-400">{notif.actorName}</bdi>
          </p>
        ) : (
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            <bdi className="font-bold text-indigo-600 dark:text-indigo-400">{notif.actorName}</bdi>
            <span> updated </span>
            <bdi className="font-bold text-slate-900 dark:text-white">{notif.taskTitle || "task"}</bdi>
            <span> in </span>
            <bdi className="font-semibold text-slate-600 dark:text-slate-400">{notif.projectName}</bdi>
          </p>
        );

      case "member_joined":
        return language === "ar" ? (
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            <span>انضم </span>
            <bdi className="font-bold text-slate-900 dark:text-white">{notif.targetName || notif.actorName}</bdi>
            <span> إلى فريق مشروع </span>
            <bdi className="font-semibold text-indigo-600 dark:text-indigo-400">{notif.projectName}</bdi>
          </p>
        ) : (
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            <bdi className="font-bold text-slate-900 dark:text-white">{notif.targetName || notif.actorName}</bdi>
            <span> joined project </span>
            <bdi className="font-semibold text-indigo-600 dark:text-indigo-400">{notif.projectName}</bdi>
          </p>
        );

      case "task_created":
        return language === "ar" ? (
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            <span>أضاف </span>
            <bdi className="font-bold text-indigo-600 dark:text-indigo-400">{notif.actorName}</bdi>
            <span> مهمة جديدة </span>
            <bdi className="font-bold text-slate-900 dark:text-white">{notif.taskTitle || "مهمة"}</bdi>
            <span> في </span>
            <bdi className="font-semibold text-slate-600 dark:text-slate-400">{notif.projectName}</bdi>
          </p>
        ) : (
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            <bdi className="font-bold text-indigo-600 dark:text-indigo-400">{notif.actorName}</bdi>
            <span> added new task </span>
            <bdi className="font-bold text-slate-900 dark:text-white">{notif.taskTitle || "task"}</bdi>
            <span> in </span>
            <bdi className="font-semibold text-slate-600 dark:text-slate-400">{notif.projectName}</bdi>
          </p>
        );

      default:
        return language === "ar" ? (
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            <span>تم تحديث بيانات مشروع </span>
            <bdi className="font-bold text-slate-900 dark:text-white">{notif.projectName}</bdi>
            <span> بواسطة </span>
            <bdi className="font-semibold text-indigo-600 dark:text-indigo-400">{notif.actorName}</bdi>
          </p>
        ) : (
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            <bdi className="font-bold text-indigo-600 dark:text-indigo-400">{notif.actorName}</bdi>
            <span> updated workspace </span>
            <bdi className="font-bold text-slate-900 dark:text-white">{notif.projectName}</bdi>
          </p>
        );
    }
  };

  return (
    <div className="relative shrink-0" ref={containerRef}>
      {/* Trigger Bell Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        title={t("notifications")}
        aria-label={t("notifications")}
        aria-expanded={isOpen}
        aria-haspopup="true"
        className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl border transition-all cursor-pointer flex items-center justify-center shadow-2xs ${
          isOpen
            ? "border-indigo-500 ring-2 ring-indigo-500/25 bg-indigo-50/80 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400"
            : "border-slate-200/90 dark:border-slate-800 bg-white/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/80"
        }`}
      >
        <Bell className="w-4 h-4 transition-transform hover:scale-110" />

        {/* Unread badge counter */}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -end-1 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white font-extrabold text-[10px] leading-tight flex items-center justify-center ring-2 ring-white dark:ring-slate-900 shadow-sm animate-in zoom-in-75 duration-150">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div
          className={`fixed sm:absolute top-16 sm:top-auto sm:mt-2 end-3 sm:end-0 w-[calc(100vw-1.5rem)] sm:w-96 max-w-sm bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col max-h-[80vh] sm:max-h-[30rem] z-50 transform-gpu overflow-hidden animate-in fade-in zoom-in-95 duration-150`}
          role="dialog"
          aria-label={t("notifications")}
        >
          {/* Header */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/60 dark:bg-slate-900/60 backdrop-blur-xs">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>{t("notifications")}</span>
                {unreadCount > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900">
                    {unreadCount} {t("newNotificationsCount")}
                  </span>
                )}
              </h3>
            </div>

            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  title={t("markAllAsRead")}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer text-xs flex items-center gap-1"
                >
                  <CheckCheck className="w-4 h-4" />
                </button>
              )}
              {allNotifications.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  title={t("clearNotifications")}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer text-xs"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 p-2 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={`flex-1 py-1.5 px-2 rounded-xl text-center transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === "all"
                  ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <span>{t("all")}</span>
              <span className="text-[10px] text-slate-400">({allNotifications.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("unread")}
              className={`flex-1 py-1.5 px-2 rounded-xl text-center transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === "unread"
                  ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <span>{t("unread")}</span>
              {unreadCount > 0 && (
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-rose-500 text-white font-bold">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("invitations")}
              className={`flex-1 py-1.5 px-2 rounded-xl text-center transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === "invitations"
                  ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <span>{t("invitations")}</span>
              {invitationCount > 0 && (
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-indigo-500 text-white font-bold">
                  {invitationCount}
                </span>
              )}
            </button>
          </div>

          {/* Notifications List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredNotifications.length === 0 ? (
              <div className="py-12 px-6 text-center flex flex-col items-center justify-center">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500 mb-3">
                  <Inbox className="w-6 h-6 stroke-[1.5]" />
                </div>
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {t("noNotifications")}
                </h4>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 max-w-[220px]">
                  {t("noNotificationsDesc")}
                </p>
              </div>
            ) : (
              filteredNotifications.map((notif) => {
                return (
                  <div
                    key={notif.id}
                    onClick={() => handleNotificationClick(notif)}
                    className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer relative group ${
                      notif.isRead
                        ? "bg-white dark:bg-slate-900 hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                        : "bg-indigo-50/40 dark:bg-indigo-950/20 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/30"
                    }`}
                  >
                    {/* Unread dot indicator */}
                    {!notif.isRead && (
                      <span className="absolute top-4 start-1.5 w-1.5 h-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                    )}

                    {/* Type icon */}
                    {renderIcon(notif.type)}

                    {/* Notification content */}
                    <div className="flex-1 min-w-0">
                      {renderNotificationMessage(notif)}

                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                          {formatRelativeTime(notif.createdAt, language)}
                        </span>

                        <span className="inline-flex items-center gap-1 text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                          <span>{t("viewProject")}</span>
                          <ExternalLink className="w-3 h-3" />
                        </span>
                      </div>
                    </div>

                    {/* Quick Dismiss button on hover */}
                    <button
                      type="button"
                      onClick={(e) => handleDismiss(e, notif)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-all cursor-pointer"
                      title={t("clearNotifications")}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
