import { useEffect, useState, type SyntheticEvent } from 'react';
import { clearDoneTasks, createTask, deleteTask, fetchTasks, updateTask } from '../api/tasks';
import {
  COLUMNS,
  PRIORITIES,
  PRIORITY_LABELS,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from '../types';

const MAX_TITLE_LENGTH = 80;
const MAX_ASSIGNEE_LENGTH = 40;
const SEARCH_DEBOUNCE_MS = 300;
const UNASSIGNED_FILTER = '__unassigned__';

function collectAssignees(tasks: Task[]): string[] {
  const names = new Set<string>();
  for (const task of tasks) {
    if (task.assignee) {
      names.add(task.assignee);
    }
  }
  return Array.from(names).sort((a, b) => a.localeCompare(b));
}

function matchesActiveFilters(
  task: Task,
  filters: { q: string; assignee: string; priority: TaskPriority | '' },
): boolean {
  const trimmedQ = filters.q.trim().toLowerCase();
  if (trimmedQ && !task.title.toLowerCase().includes(trimmedQ)) {
    return false;
  }
  if (filters.assignee === UNASSIGNED_FILTER) {
    if (task.assignee !== null) {
      return false;
    }
  } else if (filters.assignee && task.assignee !== filters.assignee) {
    return false;
  }
  if (filters.priority && task.priority !== filters.priority) {
    return false;
  }
  return true;
}

export function BoardPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | ''>('');
  const [knownAssignees, setKnownAssignees] = useState<string[]>([]);

  const [title, setTitle] = useState('');
  const [assignee, setAssignee] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAssignee, setEditAssignee] = useState('');
  const [editPriority, setEditPriority] = useState<TaskPriority>('medium');
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [searchQuery]);

  useEffect(() => {
    let active = true;
    fetchTasks({ q: debouncedQuery, assignee: assigneeFilter, priority: priorityFilter })
      .then((data) => {
        if (active) {
          setTasks(data);
          if (!debouncedQuery.trim() && !assigneeFilter && !priorityFilter) {
            setKnownAssignees(collectAssignees(data));
          }
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load tasks');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [debouncedQuery, assigneeFilter, priorityFilter]);

  async function handleCreate(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedAssignee = assignee.trim();

    if (!trimmedTitle) {
      setFormError('Title is required');
      return;
    }
    if (trimmedTitle.length > MAX_TITLE_LENGTH) {
      setFormError(`Title must be at most ${MAX_TITLE_LENGTH} characters`);
      return;
    }
    if (trimmedAssignee.length > MAX_ASSIGNEE_LENGTH) {
      setFormError(`Assignee must be at most ${MAX_ASSIGNEE_LENGTH} characters`);
      return;
    }

    setFormError(null);
    setSubmitting(true);
    try {
      const created = await createTask({
        title: trimmedTitle,
        assignee: trimmedAssignee || null,
        priority,
      });
      if (
        matchesActiveFilters(created, {
          q: debouncedQuery,
          assignee: assigneeFilter,
          priority: priorityFilter,
        })
      ) {
        setTasks((prev) => [created, ...prev]);
      }
      if (created.assignee) {
        const createdAssignee = created.assignee;
        setKnownAssignees((prev) =>
          prev.includes(createdAssignee)
            ? prev
            : [...prev, createdAssignee].sort((a, b) => a.localeCompare(b)),
        );
      }
      setTitle('');
      setAssignee('');
      setPriority('medium');
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to create task');
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(task: Task) {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditAssignee(task.assignee ?? '');
    setEditPriority(task.priority);
    setEditError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditTitle('');
    setEditAssignee('');
    setEditPriority('medium');
    setEditError(null);
  }

  async function handleSaveEdit(id: number) {
    const trimmedTitle = editTitle.trim();
    const trimmedAssignee = editAssignee.trim();

    if (!trimmedTitle) {
      setEditError('Title is required');
      return;
    }
    if (trimmedTitle.length > MAX_TITLE_LENGTH) {
      setEditError(`Title must be at most ${MAX_TITLE_LENGTH} characters`);
      return;
    }

    try {
      const updated = await updateTask(id, {
        title: trimmedTitle,
        assignee: trimmedAssignee || null,
        priority: editPriority,
      });
      setTasks((prev) =>
        matchesActiveFilters(updated, {
          q: debouncedQuery,
          assignee: assigneeFilter,
          priority: priorityFilter,
        })
          ? prev.map((t) => (t.id === id ? updated : t))
          : prev.filter((t) => t.id !== id),
      );
      cancelEdit();
    } catch (err: unknown) {
      setEditError(err instanceof Error ? err.message : 'Failed to update task');
    }
  }

  async function handleMove(task: Task, direction: -1 | 1) {
    const currentIndex = COLUMNS.findIndex((c) => c.key === task.status);
    const nextColumn = COLUMNS[currentIndex + direction];
    if (!nextColumn) {
      return;
    }

    try {
      const updated = await updateTask(task.id, { status: nextColumn.key as TaskStatus });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to move task');
    }
  }

  async function handleDelete(task: Task) {
    if (!window.confirm(`Delete "${task.title}"?`)) {
      return;
    }

    try {
      await deleteTask(task.id);
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete task');
    }
  }

  async function handleClearDone() {
    try {
      await clearDoneTasks();
      setTasks((prev) => prev.filter((t) => t.status !== 'done'));
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to clear done tasks');
    }
  }

  return (
    <div className="container">
      <header className="header">
        <h1>TeamBoard</h1>
        <p className="subtitle">Lightweight Kanban board for your sprint</p>
      </header>

      <form className="task-form" onSubmit={handleCreate} noValidate>
        <div className="form-row">
          <div className="field field-title">
            <label htmlFor="task-title">
              Task title <span className="counter">({title.trim().length}/{MAX_TITLE_LENGTH})</span>
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What needs to be done?"
              maxLength={MAX_TITLE_LENGTH + 10}
            />
          </div>
          <div className="field field-assignee">
            <label htmlFor="task-assignee">Assignee (optional)</label>
            <input
              id="task-assignee"
              type="text"
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
              placeholder="e.g. Lan"
              maxLength={MAX_ASSIGNEE_LENGTH}
            />
          </div>
          <div className="field field-priority">
            <label htmlFor="task-priority">Priority</label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
            >
              {PRIORITIES.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Adding...' : 'Add Task'}
          </button>
        </div>
        {formError && (
          <p className="error-text" role="alert">
            {formError}
          </p>
        )}
      </form>

      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}

      <section className="filter-bar" aria-label="Filter tasks">
        <div className="field field-search">
          <label htmlFor="filter-search">Search</label>
          <input
            id="filter-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tasks by title..."
          />
        </div>
        <div className="field field-filter-assignee">
          <label htmlFor="filter-assignee">Assignee</label>
          <select
            id="filter-assignee"
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
          >
            <option value="">All assignees</option>
            <option value={UNASSIGNED_FILTER}>Unassigned</option>
            {knownAssignees.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div className="field field-filter-priority">
          <label htmlFor="filter-priority">Priority</label>
          <select
            id="filter-priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | '')}
          >
            <option value="">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        {(searchQuery !== '' || assigneeFilter !== '' || priorityFilter !== '') && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setSearchQuery('');
              setDebouncedQuery('');
              setAssigneeFilter('');
              setPriorityFilter('');
            }}
          >
            Clear filters
          </button>
        )}
      </section>

      {loading ? (
        <p className="loading">Loading tasks...</p>
      ) : (
        <main className="board">
          {COLUMNS.map((col, colIndex) => {
            const colTasks = tasks.filter((t) => t.status === col.key);
            return (
              <section key={col.key} className="column">
                <h2 className="column-header">
                  <span>
                    {col.label} <span className="badge">({colTasks.length})</span>
                  </span>
                  {col.key === 'done' && (
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={handleClearDone}
                      disabled={colTasks.length === 0}
                    >
                      Clear Done
                    </button>
                  )}
                </h2>
                <div className="column-list">
                  {colTasks.length === 0 ? (
                    <p className="empty">No tasks</p>
                  ) : (
                    colTasks.map((task) => (
                      <article key={task.id} className="card">
                        {editingId === task.id ? (
                          <div className="edit-box">
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              aria-label="Edit task title"
                              maxLength={MAX_TITLE_LENGTH + 10}
                            />
                            <input
                              type="text"
                              value={editAssignee}
                              onChange={(e) => setEditAssignee(e.target.value)}
                              placeholder="Assignee (optional)"
                              aria-label="Edit assignee"
                              maxLength={MAX_ASSIGNEE_LENGTH}
                            />
                            <select
                              value={editPriority}
                              onChange={(e) => setEditPriority(e.target.value as TaskPriority)}
                              aria-label="Edit priority"
                            >
                              {PRIORITIES.map((p) => (
                                <option key={p.key} value={p.key}>
                                  {p.label}
                                </option>
                              ))}
                            </select>
                            {editError && (
                              <p className="error-text" role="alert">
                                {editError}
                              </p>
                            )}
                            <div className="card-actions">
                              <button
                                type="button"
                                className="btn-primary btn-sm"
                                onClick={() => handleSaveEdit(task.id)}
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                className="btn-secondary btn-sm"
                                onClick={cancelEdit}
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="card-header-row">
                              <div className="card-title">{task.title}</div>
                              <span className={`priority-badge priority-${task.priority}`}>
                                {PRIORITY_LABELS[task.priority] ?? task.priority}
                              </span>
                            </div>
                            <div className="card-meta">
                              Owner: <span>{task.assignee ?? 'Unassigned'}</span>
                            </div>
                            <div className="card-actions">
                              <button
                                type="button"
                                className="btn-secondary btn-sm"
                                disabled={colIndex === 0}
                                onClick={() => handleMove(task, -1)}
                                title="Move left"
                              >
                                ←
                              </button>
                              <button
                                type="button"
                                className="btn-secondary btn-sm"
                                disabled={colIndex === COLUMNS.length - 1}
                                onClick={() => handleMove(task, 1)}
                                title="Move right"
                              >
                                →
                              </button>
                              <button
                                type="button"
                                className="btn-secondary btn-sm"
                                onClick={() => startEdit(task)}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn-danger btn-sm"
                                onClick={() => handleDelete(task)}
                              >
                                Delete
                              </button>
                            </div>
                          </>
                        )}
                      </article>
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </main>
      )}
    </div>
  );
}
