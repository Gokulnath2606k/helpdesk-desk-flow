export type Role = "employee" | "agent" | "admin";
export type Status = "new" | "open" | "pending" | "resolved" | "closed";
export type Priority = "low" | "medium" | "high" | "urgent";
export type Impact = "individual" | "team" | "department" | "organization";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  department: string;
  title: string;
  team?: string;
  active: boolean;
}

export interface Comment {
  id: string;
  authorId: string;
  body: string;
  internal: boolean;
  createdAt: number;
}

export interface TicketEvent {
  id: string;
  at: number;
  actorId: string;
  action: string;
}

export interface Attachment {
  name: string;
  size: number;
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  category: string;
  subcategory: string;
  priority: Priority;
  status: Status;
  department: string;
  impact: Impact;
  requesterId: string;
  assigneeId: string | null;
  team: string;
  createdAt: number;
  updatedAt: number;
  firstResponseAt?: number;
  resolvedAt?: number;
  closedAt?: number;
  resolutionCategory?: string;
  resolutionNote?: string;
  attachments: Attachment[];
  comments: Comment[];
  history: TicketEvent[];
}

export interface Notification {
  id: string;
  userId: string;
  text: string;
  ticketId?: string;
  read: boolean;
  at: number;
}

export interface AuditEntry {
  id: string;
  at: number;
  actorId: string;
  action: string;
  target: string;
}

export interface SlaPolicy {
  priority: Priority;
  responseHours: number;
  resolutionHours: number;
}

export interface Category {
  name: string;
  subcategories: string[];
}

export interface Team {
  name: string;
  description: string;
  memberIds: string[];
}

export interface Article {
  id: string;
  title: string;
  topic: string;
  summary: string;
  body: string[];
  views: number;
  helpful: number;
  notHelpful: number;
  updatedAt: number;
}

export interface Settings {
  companyName: string;
  reopenWindowDays: number;
  emailNotifications: boolean;
  autoCloseDays: number;
  announcement: string;
}

export interface HDState {
  users: User[];
  tickets: Ticket[];
  notifications: Notification[];
  audit: AuditEntry[];
  sla: SlaPolicy[];
  categories: Category[];
  departments: string[];
  teams: Team[];
  articles: Article[];
  settings: Settings;
  nextTicketNo: number;
}
