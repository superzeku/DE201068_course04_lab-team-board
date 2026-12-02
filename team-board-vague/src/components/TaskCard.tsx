import React from 'react';
import { Calendar, GripVertical, Pencil, Trash2 } from 'lucide-react';
import { Priority, Task, TeamMember } from '../types';

interface TaskCardProps {
  task: Task;
  assignee?: TeamMember;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
  onDragStart: (e: React.DragEvent, taskId: string) => void;
}

const PRIORITY_STYLES: Record<Priority, string> = {
  low: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  medium: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  high: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  urgent: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
};

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  assignee,
  onEdit,
  onDelete,
  onDragStart,
}) => {
  const isOverdue =
    task.dueDate &&
    task.columnId !== 'done' &&
    new Date(task.dueDate) < new Date(new Date().toDateString());

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, task.id)}
      className="group relative rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition-all hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700 cursor-grab active:cursor-grabbing"
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <span
          className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium capitalize ${PRIORITY_STYLES[task.priority]}`}
        >
          {task.priority}
        </span>

        <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
          <button
            type="button"
            onClick={() => onEdit(task)}
            aria-label="Edit task"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            aria-label="Delete task"
            className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <GripVertical className="h-3.5 w-3.5 text-slate-300 dark:text-slate-600" />
        </div>
      </div>

      <h3 className="mb-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
        {task.title}
      </h3>

      {task.description && (
        <p className="mb-3 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
          {task.description}
        </p>
      )}

      {task.tags.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {task.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800/80">
        {task.dueDate ? (
          <div
            className={`flex items-center gap-1 text-xs ${
              isOverdue
                ? 'font-medium text-rose-600 dark:text-rose-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>{task.dueDate}</span>
          </div>
        ) : (
          <span className="text-xs text-slate-400">No due date</span>
        )}

        {assignee ? (
          <div
            title={`${assignee.name} (${assignee.role})`}
            className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white ${assignee.color}`}
          >
            {assignee.initials}
          </div>
        ) : (
          <div
            title="Unassigned"
            className="flex h-6 w-6 items-center justify-center rounded-full border border-dashed border-slate-300 text-[10px] text-slate-400 dark:border-slate-700"
          >
            ?
          </div>
        )}
      </div>
    </div>
  );
};
