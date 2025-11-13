import { User } from "@/lib/interfaces";

export interface FormData {
  id?: string;
  incidentNo: number
  unitName: string;
  irCreatedByUnit: string;
  type: string;
  serviceman: string;  
  servicemanObject?: User;
  dateOfIncident: Date | undefined;
  dateOfReport: Date | undefined;
  time: string;
  location: string;
  description: string;
  updates: string;
  followUpAction: string;
  followUpActionOther: string;
  nokInformed: string;
  hhqGsoc: string;
  itiDoo: string;
  whatsapp9Doo: string;
  call9DivDoo: string;
  gsocVerbal: string;
  asisReport: string;
  reportedBy: string;
  createdAt?: Date | undefined
}