import React from "react";
import {
  Calendar,
  User,
  Clock,
  MoreVertical,
  Edit2,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Lock,
  GripVertical,
  Move,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { Task, TaskPriority, TaskStatus, UserProfile } from "@/src/types";
import { isTaskOverdue, formatDate } from "@/src/lib/dateUtils";
import { useLanguage } from "@/src/context/LanguageContext";

interface TaskCardProps {
  task: Task;
  isOwner: boolean;
  currentUser: UserProfile;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onStatusChange: (task: Task, newStatus: TaskStatus) => void;
  isDragging?: boolean;
  onDragStartCard?: (task: Task) => void;
  onDragEndCard?: () => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  isOwner,
  currentUser,
  onEdit,
  onDelete,
  onStatusChange,
  isDragging = false,
  onDragStartCard,
  onDragEndCard,
}) => {
  const { t, language } = useLanguage();
  const overdue = isTaskOverdue(task);

  // Authorization checks per SRS matrix
  const isCreator = task.createdBy === currentUser.uid;
  const isAssignee = task.assigneeId === currentUser.uid;

  const canEdit = isOwner || isCreator || isAssignee;
  const canDelete = isOwner || isCreator;
  const canChangeStatus = isOwner || isAssignee;

  // Drag start
  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData("text/plain", task.id);
    e.dataTransfer.effectAllowed = "move";
    onDragStartCard?.(task);
  };

  const handleDragEnd = () => {
    onDragEndCard?.();
  };

  const getPriorityBadge = (priority: TaskPriority) => {
    switch (priority) {
      case "high":
        return {
          bg: "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900",
          label: t("high"),
        };
      case "medium":
        return {
          bg: "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900",
          label: t("medium"),
        };
      case "low":
      default:
        return {
          bg: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700",
          label: t("low"),
        };
    }
  };

  const pBadge = getPriorityBadge(task.priority);

  return (
    <div
      draggable={canChangeStatus}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      className={`group relative rounded-2xl p-4 border transition-all duration-200 select-none ${
        canChangeStatus
          ? "cursor-grab active:cursor-grabbing hover:-translate-y-0.5"
          : "cursor-default"
      } ${
        isDragging
          ? "border-2 border-dashed border-[#05a1f6] bg-[#05a1f6]/10 dark:bg-[#05a1f6]/15 ring-4 ring-[#05a1f6]/20 opacity-80 scale-[0.98] shadow-lg shadow-[#05a1f6]/10"
          : overdue
          ? "bg-white dark:bg-slate-900 border-rose-300 dark:border-rose-900/80 ring-1 ring-rose-400/20 shadow-xs hover:shadow-md"
          : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-xs hover:shadow-md"
      }`}
    >
      {/* Dynamic Dragging Active Banner */}
      {isDragging && (
        <div className="mb-3 px-3 py-1.5 rounded-xl bg-[#05a1f6] text-white flex items-center justify-between text-xs font-black animate-pulse">
          <div className="flex items-center gap-1.5">
            <Move className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>
              {language === "ar"
                ? "🚀 أنت تحرّك هذه المهمة الآن..."
                : "🚀 Moving this task..."}
            </span>
          </div>
          <span className="text-[10px] font-bold bg-white/20 px-1.5 py-0.5 rounded-md">
            {language === "ar" ? "أفلت للنقل" : "Drop to move"}
          </span>
        </div>
      )}

      {/* Top Header: Drag Handle, Priority badge & Quick Actions */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          {canChangeStatus && (
            <div
              className="text-slate-400 hover:text-[#05a1f6] dark:hover:text-[#05a1f6] transition-colors shrink-0"
              title={language === "ar" ? "اسحب لتحريك المهمة" : "Drag to move task"}
            >
              <GripVertical className="w-3.5 h-3.5 stroke-[2.5]" />
            </div>
          )}
          <span
            className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${pBadge.bg}`}
          >
            {pBadge.label}
          </span>
          {overdue && (
            <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-600 text-white animate-pulse">
              <AlertCircle className="w-3 h-3" />
              <span>{language === "ar" ? "متأخرة" : "Overdue"}</span>
            </span>
          )}
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
          {canEdit && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEdit(task);
              }}
              title={t("editTask")}
              className="p-1 rounded-lg text-slate-400 hover:text-[#05a1f6] dark:hover:text-[#05a1f6] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
          )}

          {canDelete && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(task);
              }}
              title={t("deleteTask")}
              className="p-1 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Title */}
      <h4
        className={`text-sm font-bold leading-snug line-clamp-2 transition-colors ${
          isDragging
            ? "text-[#05a1f6] dark:text-[#05a1f6]"
            : "text-slate-900 dark:text-white"
        }`}
      >
        {task.title}
      </h4>

      {/* Description excerpt */}
      {task.description && (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
          {task.description}
        </p>
      )}

      {/* Footer: Due date & Assignee */}
      <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-xs">
        {/* Due date */}
        <div
          className={`flex items-center gap-1.5 font-medium ${
            overdue
              ? "text-rose-600 dark:text-rose-400 font-bold"
              : "text-slate-500 dark:text-slate-400"
          }`}
          title={task.dueDate || undefined}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span className="text-[11px]">{formatDate(task.dueDate, language)}</span>
        </div>

        {/* Assignee pill */}
        <div className="flex items-center gap-1.5">
          {task.assigneeId ? (
            <div
              className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-medium"
              title={`${t("assignee")}: ${task.assigneeName || task.assigneeEmail || ""}`}
            >
              <User className="w-3 h-3 text-[#05a1f6]" />
              <span className="max-w-[80px] truncate">
                {task.assigneeId === currentUser.uid
                  ? (currentUser.displayName || task.assigneeName || currentUser.email.split("@")[0])
                  : (task.assigneeName || task.assigneeEmail?.split("@")[0])}
              </span>
            </div>
          ) : (
            <span className="text-[11px] text-slate-400 italic">
              {t("unassigned")}
            </span>
          )}
        </div>
      </div>

      {/* Mobile-Optimized 1-Tap Status Switcher (Ensures complete mobile responsiveness) */}
      {canChangeStatus && !isDragging && (
        <div className="sm:hidden mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-1 text-[10px]">
          <span className="text-slate-400 font-bold shrink-0">
            {language === "ar" ? "نقل إلى:" : "Move:"}
          </span>
          <div className="flex items-center gap-1">
            {task.status !== "todo" && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onStatusChange(task, "todo");
                }}
                className="px-2 py-0.5 rounded-md font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 cursor-pointer"
              >
                {t("todo")}
              </button>
            )}
            {task.status !== "in_progress" && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onStatusChange(task, "in_progress");
                }}
                className="px-2 py-0.5 rounded-md font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900 cursor-pointer"
              >
                {t("in_progress")}
              </button>
            )}
            {task.status !== "done" && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onStatusChange(task, "done");
                }}
                className="px-2 py-0.5 rounded-md font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900 cursor-pointer"
              >
                {t("done")}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
