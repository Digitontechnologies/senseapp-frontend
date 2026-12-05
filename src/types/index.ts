export type UserRole = 'ADMIN' | 'TELECALLER' | 'TRAINER';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string | null;
  trainerId?: string | null;
}

export interface Course {
  id: string;
  code: string;
  name: string;
  slug: string;
  description: string;
  highlights: string[];
  durationDays: number;
  trainingMode: string;
  platform: string;
  currentFee: number;
  isActive: boolean;
  _count?: {
    leads: number;
    registrations: number;
    students: number;
    batches: number;
  };
}

export type LeadStatus =
  | 'NEW'
  | 'ASSIGNED'
  | 'CONTACTED'
  | 'INTERESTED'
  | 'NOT_INTERESTED'
  | 'NO_RESPONSE'
  | 'FOLLOW_UP_REQUIRED'
  | 'REGISTRATION_LINK_SENT'
  | 'REGISTRATION_COMPLETED'
  | 'CONVERTED'
  | 'LOST';

export interface Lead {
  id: string;
  leadCode: string;
  studentName: string;
  phone: string;
  email: string;
  collegeName: string;
  degree: string;
  department: string;
  yearOfStudy: string;
  courseId: string;
  source: string;
  utmCampaign?: string | null;
  status: LeadStatus;
  assignedToId?: string | null;
  lastContactDate?: string | null;
  nextFollowUpDate?: string | null;
  notes?: string | null;
  registrationToken?: string | null;
  createdAt: string;
  course?: { id: string; name: string; code: string };
  assignedTo?: { id: string; name: string; email: string } | null;
  registration?: { id: string; registrationCode: string; status: string } | null;
  activities?: Array<{
    id: string;
    actionType: string;
    previousStatus?: LeadStatus | null;
    newStatus?: LeadStatus | null;
    note?: string | null;
    nextFollowUpDate?: string | null;
    createdAt: string;
    user?: { id: string; name: string; role: UserRole } | null;
  }>;
}
