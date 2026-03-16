export type ProjectType =
  | "WEB_DEVELOPMENT"
  | "APP_DEVELOPMENT"
  | "DIGITAL_MARKETING"
  | "SEO"
  | "SOCIAL_MEDIA"
  | "AUTOMATION"
  | "OTHER";

export type ProjectStatus =
  | "PLANNING"
  | "DESIGN"
  | "DEVELOPMENT"
  | "TESTING"
  | "DEPLOYMENT"
  | "MAINTENANCE"
  | "COMPLETED"
  | "ON_HOLD"
  | "CANCELLED";

export interface Project {
  id: string;
  name: string;
  description?: string;
  clientId: string;
  type: ProjectType;
  status: ProjectStatus;
  startDate?: Date;
  endDate?: Date;
  budget?: number;
  managerId?: string;
  teamMemberIds?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateProjectDto {
  name: string;
  description?: string;
  clientId: string;
  type: ProjectType;
  status?: ProjectStatus;
  startDate?: Date;
  endDate?: Date;
  budget?: number;
  managerId?: string;
}
