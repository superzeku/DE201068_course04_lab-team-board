import { Column, Task, TeamMember } from '../types';

export const COLUMNS: Column[] = [
  { id: 'todo', title: 'To Do', accentColor: 'bg-slate-400' },
  { id: 'in_progress', title: 'In Progress', accentColor: 'bg-blue-500' },
  { id: 'review', title: 'In Review', accentColor: 'bg-amber-500' },
  { id: 'done', title: 'Done', accentColor: 'bg-emerald-500' },
];

export const TEAM_MEMBERS: TeamMember[] = [
  { id: 'm1', name: 'Alex Rivera', role: 'Frontend Lead', initials: 'AR', color: 'bg-indigo-500' },
  { id: 'm2', name: 'Maya Chen', role: 'Product Designer', initials: 'MC', color: 'bg-rose-500' },
  { id: 'm3', name: 'Samir Patel', role: 'Backend Engineer', initials: 'SP', color: 'bg-emerald-600' },
  { id: 'm4', name: 'Jordan Kim', role: 'QA & DevOps', initials: 'JK', color: 'bg-amber-600' },
];

export const INITIAL_TASKS: Task[] = [
  {
    id: 't1',
    title: 'Design new onboarding flow',
    description: 'Create wireframes and interactive prototypes for the 3-step user onboarding experience.',
    columnId: 'in_progress',
    priority: 'high',
    assigneeId: 'm2',
    dueDate: '2026-12-08',
    tags: ['Design', 'UX'],
    createdAt: '2026-12-01T09:00:00Z',
  },
  {
    id: 't2',
    title: 'Implement OAuth2 token refresh',
    description: 'Add silent token refresh interceptor to the API client with retry queue.',
    columnId: 'todo',
    priority: 'urgent',
    assigneeId: 'm3',
    dueDate: '2026-12-05',
    tags: ['Backend', 'Auth'],
    createdAt: '2026-12-01T10:30:00Z',
  },
  {
    id: 't3',
    title: 'Set up Playwright E2E suite',
    description: 'Configure CI workflow to run smoke tests on every pull request.',
    columnId: 'review',
    priority: 'medium',
    assigneeId: 'm4',
    dueDate: '2026-12-10',
    tags: ['QA', 'CI/CD'],
    createdAt: '2026-11-30T14:15:00Z',
  },
  {
    id: 't4',
    title: 'Build responsive sidebar navigation',
    description: 'Support collapsible states on desktop and drawer mode on mobile viewports.',
    columnId: 'done',
    priority: 'medium',
    assigneeId: 'm1',
    dueDate: '2026-12-02',
    tags: ['Frontend', 'UI'],
    createdAt: '2026-11-28T11:00:00Z',
  },
  {
    id: 't5',
    title: 'Audit database query indexes',
    description: 'Profile slow queries on the tasks and activity tables and add composite indexes.',
    columnId: 'todo',
    priority: 'low',
    assigneeId: 'm3',
    dueDate: '2026-12-15',
    tags: ['Performance'],
    createdAt: '2026-12-01T16:00:00Z',
  },
];
