import apiClient from '@/shared/api/apiClient';
import { Project } from '../../report/model/types';

export const projectApi = {
  getProjects: async (): Promise<Project[]> => {
    const response = await apiClient.get<{ status: string; data: { projects: Project[] } }>('/projects');
    return response.data.data.projects;
  },

  createProject: async (data: { name: string; description?: string }): Promise<Project> => {
    const response = await apiClient.post<{ status: string; data: { project: Project } }>('/projects', data);
    return response.data.data.project;
  },

  updateProject: async (id: string, data: { name?: string; description?: string; isActive?: boolean }): Promise<Project> => {
    const response = await apiClient.patch<{ status: string; data: { project: Project } }>(`/projects/${id}`, data);
    return response.data.data.project;
  },

  deleteProject: async (id: string): Promise<void> => {
    await apiClient.delete(`/projects/${id}`);
  },
};
