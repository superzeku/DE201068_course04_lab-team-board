import { useEffect, useState, type FormEvent } from 'react';
import { loadTasks, saveTasks } from './storage';
import { COLUMNS, type ColumnId, type Task } from './types';
import './App.css';

const MAX_TITLE_LENGTH = 80;

function createTaskId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function validateTitle(rawTitle: string): string | null {
  const trimmed = rawTitle.trim();
  if (trimmed.length === 0) {
    return 'Task title is required.';
  }
  if (trimmed.length > MAX_TITLE_LENGTH) {
    return `Task title must be ${MAX_TITLE_LENGTH} characters or fewer.`;
  }
  return null;
}

export default function App() {
  const [tasks, setTasks] = useState<Task[]>(() => loadTasks());
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationError = validateTitle(title);
    if (validationError) {
      setError(validationError);
      return;
    }

    const newTask: Task = {
      id: createTaskId(),
      title: title.trim(),
      column: 'todo',
      createdAt: Date.now(),
    };

    setTasks((prev) => [...prev, newTask]);
    setTitle('');
    setError(null);
  }

  function handleTitleChange(value: string) {
    setTitle(value);
    if (error) {
      setError(null);
    }
  }

  function moveTask(taskId: string, direction: -1 | 1) {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) {
          return task;
        }
        const currentIndex = COLUMNS.findIndex((col) => col.id === task.column);
        const nextIndex = currentIndex + direction;
        if (nextIndex < 0 || nextIndex >= COLUMNS.length) {
          return task;
        }
        const nextColumn: ColumnId = COLUMNS[nextIndex].id;
        return { ...task, column: nextColumn };
      }),
    );
  }

  function deleteTask(taskId: string) {
    setTasks((prev) => prev.filter((task) => task.id !== taskId));
  }

  const trimmedLength = title.trim().length;

  return (
    <div className="app">
      <header className="board-header">
        <div>
          <h1>Team Board</h1>
          <p className="board-subtitle">
            Organize team tasks across To do, Doing, and Done.
          </p>
        </div>
      </header>

      <section className="task-composer" aria-label="Add a new task">
        <form className="task-form" onSubmit={handleSubmit} noValidate>
          <div className="input-group">
            <label htmlFor="task-title-input" className="sr-only">
              Task title
            </label>
            <input
              id="task-title-input"
              type="text"
              className={`task-input${error ? ' task-input-error' : ''}`}
              placeholder="Add a task title (max 80 characters)..."
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'task-title-error' : 'task-title-hint'}
            />
            <button type="submit" className="add-button">
              Add task
            </button>
          </div>
          <div className="form-meta">
            {error ? (
              <p id="task-title-error" className="error-message" role="alert">
                {error}
              </p>
            ) : (
              <span id="task-title-hint" className="hint-message">
                New tasks start in To do.
              </span>
            )}
            <span
              className={`char-counter${
                trimmedLength > MAX_TITLE_LENGTH ? ' char-counter-over' : ''
              }`}
            >
              {trimmedLength}/{MAX_TITLE_LENGTH}
            </span>
          </div>
        </form>
      </section>

      <main className="board-columns">
        {COLUMNS.map((column, colIndex) => {
          const columnTasks = tasks.filter((task) => task.column === column.id);
          const isFirst = colIndex === 0;
          const isLast = colIndex === COLUMNS.length - 1;

          return (
            <section
              key={column.id}
              className="board-column"
              aria-labelledby={`column-heading-${column.id}`}
            >
              <div className="column-header">
                <h2 id={`column-heading-${column.id}`}>{column.label}</h2>
                <span className="column-count">{columnTasks.length}</span>
              </div>

              {columnTasks.length === 0 ? (
                <p className="empty-column">No tasks in {column.label}.</p>
              ) : (
                <ul className="task-list">
                  {columnTasks.map((task) => (
                    <li key={task.id} className="task-card">
                      <p className="task-title">{task.title}</p>
                      <div className="task-actions">
                        <div className="move-actions">
                          <button
                            type="button"
                            className="action-button"
                            onClick={() => moveTask(task.id, -1)}
                            disabled={isFirst}
                            aria-label={`Move "${task.title}" left`}
                            title="Move left"
                          >
                            ← Left
                          </button>
                          <button
                            type="button"
                            className="action-button"
                            onClick={() => moveTask(task.id, 1)}
                            disabled={isLast}
                            aria-label={`Move "${task.title}" right`}
                            title="Move right"
                          >
                            Right →
                          </button>
                        </div>
                        <button
                          type="button"
                          className="action-button delete-button"
                          onClick={() => deleteTask(task.id)}
                          aria-label={`Delete "${task.title}"`}
                          title="Delete task"
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </main>
    </div>
  );
}
