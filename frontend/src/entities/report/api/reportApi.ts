import apiClient from '@/shared/api/apiClient';
import { Report, CreateReportInput, UpdateReportInput, DashboardMetrics } from '../model/types';

export const reportApi = {
  createReport: async (data: CreateReportInput): Promise<Report> => {
    const response = await apiClient.post<{ status: string; data: { report: Report } }>('/reports', data);
    return response.data.data.report;
  },

  updateReport: async (id: string, data: UpdateReportInput): Promise<Report> => {
    const response = await apiClient.patch<{ status: string; data: { report: Report } }>(`/reports/${id}`, data);
    return response.data.data.report;
  },

  getHistory: async (): Promise<Report[]> => {
    const response = await apiClient.get<{ status: string; data: { reports: Report[] } }>('/reports');
    return response.data.data.reports;
  },

  getReport: async (id: string): Promise<Report> => {
    const response = await apiClient.get<{ status: string; data: { report: Report } }>(`/reports/${id}`);
    return response.data.data.report;
  },

  getDashboardMetrics: async (): Promise<DashboardMetrics> => {
    const response = await apiClient.get<{ status: string; data: DashboardMetrics }>('/reports/dashboard-metrics');
    return response.data.data;
  },

  getTeamSummary: async (filters: {
    user?: string;
    project?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<Report[]> => {
    const response = await apiClient.get<{ status: string; results: number; data: { reports: Report[] } }>(
      '/reports/team-summary',
      { params: filters }
    );
    return response.data.data.reports;
  },
};
