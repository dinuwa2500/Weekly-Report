export interface Project {
  _id: string;
  name: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'team_member' | 'manager';
  createdAt: string;
  updatedAt: string;
}

export interface Blocker {
  description: string;
  blockedByUserId?: string | { _id: string; name: string };
  category: 'Technical' | 'Design' | 'Product' | 'External' | 'Other';
}

export interface Report {
  _id: string;
  user: User;
  project: Project;
  weekStartDate: string;
  weekEndDate: string;
  tasksCompleted: string[];
  tasksPlanned: string[];
  blockers: Blocker[];
  hoursWorked: number;
  notes?: string;
  links?: string[];
  status: 'submitted' | 'pending' | 'late';
  moraleScore?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateReportInput {
  project: string;
  weekStartDate: string;
  weekEndDate: string;
  tasksCompleted: string[];
  tasksPlanned: string[];
  blockers: Blocker[];
  hoursWorked: number;
  notes?: string;
  links?: string[];
  status?: 'submitted' | 'pending' | 'late';
  moraleScore?: number;
}

export interface UpdateReportInput extends Partial<CreateReportInput> {}

export interface BlockerMetric {
  reportId: string;
  text: string;
  project: string;
  user: string;
  submittedAt: string;
}

export interface DashboardMetrics {
  totalReportsSubmittedThisWeek: number;
  totalTeamMembers: number;
  complianceRate: number;
  statusBreakdown: {
    submitted: number;
    pending: number;
    late: number;
  };
  openBlockersCount: number;
  openBlockers: BlockerMetric[];
  averageMorale?: number;
  topBlockedByUsers?: { name: string; count: number }[];
  blockerCategoryCounts?: Record<string, number>;
}
