import type { Activity, Goal, DailyLog } from './types';

export const mockActivities: Activity[] = [
  {
    id: '1',
    user_id: '1',
    name: 'Woke up',
    category: 'Health',
    type: 'boolean',
    icon: 'Sunrise',
    color: 'text-yellow-500',
    sort_order: 1,
    is_active: true,
    show_on_dashboard: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '2',
    user_id: '1',
    name: 'Exercise',
    category: 'Health',
    type: 'time_minutes',
    unit: 'min',
    icon: 'HeartPulse',
    color: 'text-red-500',
    sort_order: 2,
    is_active: true,
    show_on_dashboard: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '3',
    user_id: '1',
    name: 'Reading',
    category: 'Personal Growth',
    type: 'time_minutes',
    unit: 'min',
    icon: 'BookOpen',
    color: 'text-blue-500',
    sort_order: 3,
    is_active: true,
    show_on_dashboard: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '4',
    user_id: '1',
    name: 'Develop Game',
    category: 'Work',
    type: 'progress_percent',
    unit: '%',
    icon: 'Gamepad2',
    color: 'text-purple-500',
    sort_order: 4,
    is_active: true,
    show_on_dashboard: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '5',
    user_id: '1',
    name: 'Meditate',
    category: 'Health',
    type: 'time_minutes',
    unit: 'min',
    icon: 'BrainCircuit',
    color: 'text-cyan-500',
    sort_order: 5,
    is_active: false,
    show_on_dashboard: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export const mockGoals: Goal[] = [
  {
    id: 'g1',
    user_id: '1',
    name: 'Finish Indie Game',
    description: 'Complete and publish my first indie game on Steam.',
    start_date: '2024-01-01',
    end_date: '2024-12-31',
    target_value: 100,
    current_value: 45,
    status: 'active',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'g2',
    user_id: '1',
    name: 'Read 24 Books',
    description: 'Read two books every month for the entire year.',
    start_date: '2024-01-01',
    end_date: '2024-12-31',
    target_value: 24,
    current_value: 14,
    status: 'active',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'g3',
    user_id: '1',
    name: 'Consistent workout',
    description: 'Workout at least 3 times a week',
    start_date: '2024-07-01',
    end_date: '2024-09-30',
    target_value: 36,
    current_value: 10,
    status: 'active',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
];


const today = new Date();
const yesterday = new Date(today);
yesterday.setDate(yesterday.getDate() - 1);
const twoDaysAgo = new Date(today);
twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

export const mockDailyLogs: DailyLog[] = [
  {
    id: 'l1',
    user_id: '1',
    date: yesterday.toISOString().split('T')[0],
    reflection: 'Productive day overall. Made good progress on the game logic and managed to get a good workout in.',
    mood: 4,
    energy: 4,
    created_at: yesterday.toISOString(),
    updated_at: yesterday.toISOString(),
    items: [
      { id: 'li1', user_id: '1', daily_log_id: 'l1', activity_id: '1', status: 'done', created_at: yesterday.toISOString(), updated_at: yesterday.toISOString() },
      { id: 'li2', user_id: '1', daily_log_id: 'l1', activity_id: '2', status: 'done', duration_minutes: 45, created_at: yesterday.toISOString(), updated_at: yesterday.toISOString(), note: 'Ran 5k' },
      { id: 'li3', user_id: '1', daily_log_id: 'l1', activity_id: '3', status: 'done', duration_minutes: 30, created_at: yesterday.toISOString(), updated_at: yesterday.toISOString(), note: 'Finished "Dune"' },
      { id: 'li4', user_id: '1', daily_log_id: 'l1', activity_id: '4', status: 'done', value: 5, created_at: yesterday.toISOString(), updated_at: yesterday.toISOString(), note: 'Implemented pathfinding for enemy AI.' },
    ]
  },
  {
    id: 'l2',
    user_id: '1',
    date: twoDaysAgo.toISOString().split('T')[0],
    reflection: 'A bit of a slower day. Felt tired.',
    mood: 3,
    energy: 2,
    created_at: twoDaysAgo.toISOString(),
    updated_at: twoDaysAgo.toISOString(),
    items: [
      { id: 'li5', user_id: '1', daily_log_id: 'l2', activity_id: '1', status: 'done', created_at: twoDaysAgo.toISOString(), updated_at: twoDaysAgo.toISOString() },
      { id: 'li6', user_id: '1', daily_log_id: 'l2', activity_id: '2', status: 'skipped', created_at: twoDaysAgo.toISOString(), updated_at: twoDaysAgo.toISOString() },
      { id: 'li7', user_id: '1', daily_log_id: 'l2', activity_id: '3', status: 'done', duration_minutes: 60, created_at: twoDaysAgo.toISOString(), updated_at: twoDaysAgo.toISOString(), note: 'Started "Hyperion"' },
      { id: 'li8', user_id: '1', daily_log_id: 'l2', activity_id: '4', status: 'skipped', created_at: twoDaysAgo.toISOString(), updated_at: twoDaysAgo.toISOString(), note: 'Took a break.' },
    ]
  },
];
