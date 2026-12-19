export type UserRole = 'admin' | 'lawyer' | 'staff';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  createdAt: string;
}

export interface Client {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  documentNumber?: string;
  address?: string;
  createdAt: string;
  createdBy: string;
}

export interface Case {
  id: string;
  caseNumber: string;
  title: string;
  description?: string;
  status: 'active' | 'closed' | 'pending';
  clientId: string;
  court?: string;
  dataJudInfo?: any;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface Task {
  category?: string;
  cents?: number;
  id: string;
  title: string;
  description?: string;
  dueDate: string;
  status: 'todo' | 'in-progress' | 'completed';
  caseId: string;
  assignedTo?: string;
  createdAt: string;
}

export interface TimeEntry {
  id: string;
  caseId: string;
  userId: string;
  durationMinutes: number;
  description: string;
  date: string;
  isBilled: boolean;
  hourlyRate: number;
}
