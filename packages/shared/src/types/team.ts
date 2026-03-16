export interface TeamMember {
  id: string;
  userId: string;
  projectId: string;
  role: string;
  joinedAt: Date;
}

export interface Department {
  id: string;
  name: string;
  headId?: string;
  memberIds: string[];
}
