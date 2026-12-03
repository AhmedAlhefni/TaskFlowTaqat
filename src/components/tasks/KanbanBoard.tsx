import React, { useState } from "react";
import { Circle, Clock, CheckCircle2, Move, ArrowRight, ArrowLeft, Sparkles } from "lucide-react";
import { Task, TaskStatus, UserProfile } from "@/src/types";
import { TaskCard } from "@/src/components/tasks/TaskCard";
import { useLanguage } from "@/src/context/LanguageContext";

interface KanbanBoardProps {
  tasks: Task[];
  isOwner: boolean;
  currentUser: UserProfile;
  onEditTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
  onStatusChange: (task: Task, newStatus: TaskStatus) => Promise<void>;
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  tasks,
  isOwner,
  currentUser,
  onEditTask,
  onDeleteTask,
  onStatusChange,
}) => {
  const { t, language } = useLanguage();
  const [activeDragCol, setActiveDragCol] = useState<TaskStatus | null>(null);
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);

  const columns: {
    id: TaskStatus;
    title: string;
    icon: React.ReactNode;
    colorClasses: {
      header: string;
      badge: string;
      colBg: string;
      activeDrop: string;
    };
  }[] = [
    {
      id: "todo",
      title: t("todo"),
      icon: <Circle className="w-4 h-4 text-slate-500" />,
      colorClasses: {
        header: "text-slate-800 dark:text-slate-200",
        badge: "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300",
        colBg: "bg-slate-100/70 dark:bg-slate-900/40 border-slate-200/80 dark:border-slate-800/80",
        activeDrop: "ring-2 ring-[#05a1f6] bg-[#05a1f6]/10 dark:bg-[#05a1f6]/20 border-[#05a1f6]",
      },
    },
    {
      id: "in_progress",
      title: t("in_progress"),
      icon: <Clock className="w-4 h-4 text-amber-500 animate-spin-slow" />,
      colorClasses: {
        header: "text-amber-700 dark:text-amber-400",
        badge: "bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900",
        colBg: "bg-amber-50/30 dark:bg-amber-950/10 border-amber-200/50 dark:border-amber-900/30",
        activeDrop: "ring-2 ring-amber-500 bg-amber-50/60 dark:bg-amber-950/30 border-amber-400",
      },
    },
    {
      id: "done",
      title: t("done"),
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-500" />,
      colorClasses: {
        header: "text-emerald-700 dark:text-emerald-400",
        badge: "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900",
        colBg: "bg-emerald-50/30 dark:bg-emerald-950/10 border-emerald-200/50 dark:border-emerald-900/30",
        activeDrop: "ring-2 ring-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-400",
      },
    },
  ];

  const handleDragOver = (e: React.DragEvent, colId: TaskStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (activeDragCol !== colId) {
      setActiveDragCol(colId);
    }
  };

  const handleDragLeave = (e: React.DragEvent, colId: TaskStatus) => {
    e.preventDefault();
    const related = e.relatedTarget as Node | null;
    if (related && e.currentTarget.contains(related)) {
      // Still hovering inside the column
      return;
    }
    if (activeDragCol === colId) {
      setActiveDragCol(null);
    }
  };

  const handleDrop = async (e: React.DragEvent, targetStatus: TaskStatus) => {
    e.preventDefault();
    setActiveDragCol(null);
    const taskId = e.dataTransfer.getData("text/plain") || draggingTaskId;
    setDraggingTaskId(null);
    setDraggedTask(null);
    if (!taskId) return;

    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.status === targetStatus) return;

    await onStatusChange(task, targetStatus);
  };

  const handleDragEndGlobal = () => {
    setDraggingTaskId(null);
    setDraggedTask(null);
    setActiveDragCol(null);
  };

  return (
    <div className="space-y-4">
      {/* Floating HUD Indicator when dragging a task */}
      {draggedTask && (
        <div className="sticky top-2 z-30 mx-auto max-w-lg w-full px-4 py-3 rounded-2xl bg-[#0e1521] text-white shadow-2xl border border-[#05a1f6] flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#05a1f6] flex items-center justify-center text-white shrink-0 animate-bounce">
              <Move className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div className="min-w-0 text-start">
              <p className="text-xs font-black truncate text-white">
                {language === "ar" ? `تحريك: «${draggedTask.title}»` : `Moving: "${draggedTask.title}"`}
              </p>
              <p className="text-[11px] text-slate-300 truncate">
                {language === "ar"
                  ? "أفلت المهمة فوق أي عمود لتغيير حالتها فوراً"
                  : "Drop above any column to update its status"}
              </p>
            </div>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#05a1f6]/20 text-[#05a1f6] border border-[#05a1f6]/40 shrink-0">
            {language === "ar" ? "قيد السحب" : "Dragging"}
          </span>
        </div>
      )}

      {/* Helper text for drag & drop */}
      <div className="text-[11px] text-slate-400 dark:text-slate-500 text-end flex items-center justify-end gap-1.5">
        <Sparkles className="w-3.5 h-3.5 text-[#05a1f6]" />
        <span>{t("dragDropHelp")}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6 items-start">
        {columns.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.id);
          const isDropActive = activeDragCol === col.id;

          return (
            <div
              key={col.id}
              onDragOver={(e) => handleDragOver(e, col.id)}
              onDragLeave={(e) => handleDragLeave(e, col.id)}
              onDrop={(e) => handleDrop(e, col.id)}
              className={`rounded-2xl p-4 border transition-all duration-200 min-h-[440px] flex flex-col ${
                col.colorClasses.colBg
              } ${isDropActive ? col.colorClasses.activeDrop : ""}`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200/70 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  {col.icon}
                  <h3 className={`text-sm font-bold ${col.colorClasses.header}`}>
                    {col.title}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  {isDropActive && draggedTask && draggedTask.status !== col.id && (
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#05a1f6] text-white animate-pulse">
                      {language === "ar" ? "أفلت هنا" : "Drop here"}
                    </span>
                  )}
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${col.colorClasses.badge}`}
                  >
                    {colTasks.length}
                  </span>
                </div>
              </div>

              {/* Task Cards Container (Stable Layout - Cards never jump or oscillate) */}
              <div className="flex-1 space-y-3">
                {colTasks.length === 0 && !isDropActive ? (
                  <div className="h-32 border-2 border-dashed border-slate-200 dark:border-slate-800/80 rounded-xl flex items-center justify-center p-4 text-center">
                    <span className="text-xs text-slate-400 dark:text-slate-500">
                      {t("noTasksFound")}
                    </span>
                  </div>
                ) : (
                  colTasks.map((task) => (
                    <div
                      key={task.id}
                      className={draggedTask && draggedTask.id !== task.id ? "pointer-events-none" : ""}
                    >
                      <TaskCard
                        task={task}
                        isOwner={isOwner}
                        currentUser={currentUser}
                        onEdit={onEditTask}
                        onDelete={onDeleteTask}
                        onStatusChange={onStatusChange}
                        isDragging={draggingTaskId === task.id}
                        onDragStartCard={(t) => {
                          setDraggingTaskId(t.id);
                          setDraggedTask(t);
                        }}
                        onDragEndCard={handleDragEndGlobal}
                      />
                    </div>
                  ))
                )}

                {/* Non-shifting Drop Target Slot at Bottom */}
                {isDropActive && draggedTask && draggedTask.status !== col.id && (
                  <div className="p-3.5 rounded-2xl border-2 border-dashed border-[#05a1f6] bg-[#05a1f6]/15 dark:bg-[#05a1f6]/25 text-[#05a1f6] flex items-center justify-center gap-2.5 font-bold text-xs pointer-events-none shadow-sm transition-all animate-in fade-in zoom-in-95 duration-100">
                    <Move className="w-4 h-4 stroke-[2.5]" />
                    <span>
                      {language === "ar"
                        ? `أفلت المهمة هنا لتصبح: «${col.title}»`
                        : `Drop here to move to: «${col.title}»`}
                    </span>
                  </div>
                )}

                {isDropActive && draggedTask && draggedTask.status === col.id && (
                  <div className="p-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-200/50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-center font-bold text-xs pointer-events-none">
                    <span>
                      {language === "ar"
                        ? `المهمة موجودة بالفعل في عمود: «${col.title}»`
                        : `Task is already in: «${col.title}»`}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
