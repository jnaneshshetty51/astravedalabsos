export type ClientStatus = "ACTIVE" | "INACTIVE" | "CHURNED";

export interface Client {
  id: string;
  companyName: string;
  contactPersons: ContactPerson[];
  email: string;
  phone: string;
  address?: string;
  city?: string;
  country?: string;
  website?: string;
  status: ClientStatus;
  contractValue?: number;
  contractStartDate?: Date;
  contractRenewalDate?: Date;
  accountManagerId?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ContactPerson {
  id: string;
  name: string;
  email: string;
  phone?: string;
  designation?: string;
  isPrimary: boolean;
}

export interface CreateClientDto {
  companyName: string;
  email: string;
  phone: string;
  address?: string;
  city?: string;
  country?: string;
  website?: string;
  contractValue?: number;
  contractStartDate?: Date;
  contractRenewalDate?: Date;
  accountManagerId?: string;
  notes?: string;
}
