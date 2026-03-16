export type LeadStatus =
  | "NEW"
  | "CONTACTED"
  | "QUALIFIED"
  | "PROPOSAL_SENT"
  | "NEGOTIATION"
  | "WON"
  | "LOST";

export type LeadSource =
  | "META_ADS"
  | "WEBSITE"
  | "WHATSAPP"
  | "MANUAL"
  | "LINKEDIN"
  | "REFERRAL"
  | "OTHER";

export type ServiceInterest =
  | "APP_DEVELOPMENT"
  | "WEB_DEVELOPMENT"
  | "DIGITAL_MARKETING"
  | "SEO"
  | "SOCIAL_MEDIA"
  | "AUTOMATION"
  | "AI_CHATBOT"
  | "OTHER";

export interface Lead {
  id: string;
  name: string;
  phone: string;
  email?: string;
  company?: string;
  website?: string;
  country?: string;
  source: LeadSource;
  status: LeadStatus;

  // Marketing data
  campaign?: string;
  adsetId?: string;
  adId?: string;
  leadFormId?: string;
  costPerLead?: number;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;

  // Business data
  budget?: number;
  serviceInterest?: ServiceInterest[];
  projectTimeline?: string;
  notes?: string;

  assignedToId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateLeadDto {
  name: string;
  phone: string;
  email?: string;
  company?: string;
  website?: string;
  country?: string;
  source: LeadSource;
  budget?: number;
  serviceInterest?: ServiceInterest[];
  projectTimeline?: string;
  notes?: string;
  campaign?: string;
  adsetId?: string;
  adId?: string;
  leadFormId?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}
