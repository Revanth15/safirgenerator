export interface User {
  id: string
  rank: string
  nric: string
  name: string
  pes: string
  unit: string
}

export interface FormData {
  incidentNo: number
  unitName: string
  type: string
  serviceman: string
  dateOfIncident: Date | undefined;
  dateOfReport: Date | undefined;
  time: string
  location: string
  description: string
  updates: string
  followUpAction: string
  followUpActionOther: string
  hhqGsoc: string
  nokInformed: string
  itiDoo: string
  whatsapp9Doo: string
  call9DivDoo: string
  gsocVerbal: string
  asisReport: string
  reportedBy: string
}

export interface Comds {
  id: string; 
  name: string;
  email: string;
  units: string[];
  role: "comd" | "admin"
  status: "pending" | "approved" | "rejected" | "new";
  requestedAt?: Date;
  approvedAt?: Date;
}