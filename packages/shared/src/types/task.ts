import { Priority } from "./common";

export type TaskStatus = "TODO" | "IN_PROGRESS" | "REVIEW" | "COMPLETED";

export interface Task {
  id: string;
  name: string;
  description?: string;
  projectId: string;
  assignedToId?: string;
  createdById: string;
  status: TaskStatus;
  priority: Priority;
  dueDate?: Date;
  estimatedHours?: number;
  actualHours?: number;
  tags?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface TaskComment {
  id: string;
  taskId: string;
  userId: string;
  content: string;
  createdAt: Date;
}

export interface CreateTaskDto {
  name: string;
  description?: string;
  projectId: string;
  assignedToId?: string;
  status?: TaskStatus;
  priority?: Priority;
  dueDate?: Date;
  estimatedHours?: number;
  tags?: string[];
}
