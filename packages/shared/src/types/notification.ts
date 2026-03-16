export type NotificationType =
  | "NEW_LEAD"
  | "TASK_ASSIGNED"
  | "TASK_DUE"
  | "PROJECT_UPDATE"
  | "PAYMENT_RECEIVED"
  | "DEAL_CLOSED"
  | "MENTION"
  | "SYSTEM";

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  isRead: boolean;
  link?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}
