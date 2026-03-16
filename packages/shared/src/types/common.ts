export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: Record<string, string[]>;
}

export type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export type Country = string;

export interface DateRange {
  from: Date;
  to: Date;
}
