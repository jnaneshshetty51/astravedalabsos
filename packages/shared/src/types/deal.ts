export type DealStage =
  | "LEAD"
  | "QUALIFIED_LEAD"
  | "DISCOVERY_CALL"
  | "PROPOSAL_SENT"
  | "NEGOTIATION"
  | "CLOSED_WON"
  | "CLOSED_LOST";

export interface Deal {
  id: string;
  title: string;
  leadId?: string;
  clientId?: string;
  stage: DealStage;
  value: number;
  currency: string;
  probability?: number;
  expectedCloseDate?: Date;
  notes?: string;
  assignedToId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateDealDto {
  title: string;
  leadId?: string;
  stage?: DealStage;
  value: number;
  currency?: string;
  probability?: number;
  expectedCloseDate?: Date;
  notes?: string;
}
