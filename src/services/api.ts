import axios from 'axios';
import type {
  ActivityPoint,
  AdminClassificationFeedItem,
  AdminStatistics,
  AdminStatus,
  AdminUserRecord,
  AnalyticsOverview,
  CategoryDistributionPoint,
  ClassificationRecord,
  ClassificationResult,
  EnvironmentalImpactResponse,
  User,
  WasteCategoryInfo,
  WasteCategoryKey,
} from '../types/index.ts';

export const apiClient = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

const AUTH_TOKEN_KEY = 'ecosortai_auth_token';

let inMemoryToken: string | null = localStorage.getItem(AUTH_TOKEN_KEY);

export function setAuthToken(token: string | null) {
  inMemoryToken = token;

  if (token) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(AUTH_TOKEN_KEY);
  }
}

apiClient.interceptors.request.use((config) => {
  if (inMemoryToken) {
    config.headers.Authorization = `Bearer ${inMemoryToken}`;
  }
  return config;
});

export function extractApiError(error: unknown, fallback = 'Request failed.'): string {
  if (axios.isAxiosError(error)) {
    const serverMsg = (error.response?.data as { error?: string } | undefined)?.error;
    if (serverMsg) return serverMsg;
    if (error.message) return error.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

// Auth APIs
export async function fetchAdminStatus(): Promise<AdminStatus> {
  const { data } = await apiClient.get<AdminStatus>('/auth/admin-status');
  return data;
}

export async function registerUser(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<{ access_token: string; user: User }> {
  const { data } = await apiClient.post<{ access_token: string; user: User }>(
    '/auth/register',
    payload
  );
  return data;
}

export async function loginUser(payload: {
  email: string;
  password: string;
}): Promise<{ access_token: string; user: User }> {
  const { data } = await apiClient.post<{ access_token: string; user: User }>(
    '/auth/login',
    payload
  );
  return data;
}

export async function claimAdminAccount(payload: {
  name: string;
  email: string;
  password: string;
  passcode?: string;
}): Promise<{ access_token: string; user: User }> {
  const { data } = await apiClient.post<{ access_token: string; user: User }>(
    '/auth/claim-admin',
    payload
  );
  return data;
}

export async function fetchCurrentUser(): Promise<User> {
  const { data } = await apiClient.get<{ user: User }>('/auth/me');
  return data.user;
}

// Waste Classification & History APIs
export async function classifyWasteImageApi(file: File): Promise<ClassificationResult> {
  const formData = new FormData();
  formData.append('image', file);
  const { data } = await apiClient.post<ClassificationResult>('/waste/classify', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function fetchClassificationHistory(params?: {
  category?: string;
  search?: string;
}): Promise<ClassificationRecord[]> {
  const { data } = await apiClient.get<{ items: ClassificationRecord[] }>('/waste/history', {
    params,
  });
  return data.items;
}

export async function fetchClassificationById(id: number): Promise<ClassificationRecord> {
  const { data } = await apiClient.get<ClassificationRecord>(`/waste/history/${id}`);
  return data;
}

export async function deleteClassificationById(id: number): Promise<void> {
  await apiClient.delete(`/waste/history/${id}`);
}

// Analytics APIs
export async function fetchAnalyticsOverview(): Promise<AnalyticsOverview> {
  const { data } = await apiClient.get<AnalyticsOverview>('/analytics/overview');
  return data;
}

export async function fetchCategoryDistribution(): Promise<CategoryDistributionPoint[]> {
  const { data } = await apiClient.get<{ distribution: CategoryDistributionPoint[] }>(
    '/analytics/category-distribution'
  );
  return data.distribution;
}

export async function fetchActivityTimeline(): Promise<ActivityPoint[]> {
  const { data } = await apiClient.get<{ activity: ActivityPoint[] }>('/analytics/activity');
  return data.activity;
}

export async function fetchEnvironmentalImpact(): Promise<EnvironmentalImpactResponse> {
  const { data } = await apiClient.get<EnvironmentalImpactResponse>('/analytics/impact');
  return data;
}

// Waste Management & Guidelines APIs
export async function fetchWasteCategories(): Promise<WasteCategoryInfo[]> {
  const { data } = await apiClient.get<{ categories: WasteCategoryInfo[] }>('/waste/categories');
  return data.categories;
}

export async function fetchCategoryRecommendation(
  category: WasteCategoryKey
): Promise<WasteCategoryInfo> {
  const { data } = await apiClient.get<WasteCategoryInfo>(`/waste/recommendations/${category}`);
  return data;
}

// Admin APIs
export async function fetchAdminUsers(): Promise<AdminUserRecord[]> {
  const { data } = await apiClient.get<{ users: AdminUserRecord[] }>('/admin/users');
  return data.users;
}

export async function fetchAdminStatistics(): Promise<AdminStatistics> {
  const { data } = await apiClient.get<AdminStatistics>('/admin/statistics');
  return data;
}

export async function fetchAdminClassifications(): Promise<AdminClassificationFeedItem[]> {
  const { data } = await apiClient.get<{ items: AdminClassificationFeedItem[] }>(
    '/admin/classifications'
  );
  return data.items;
}

export async function updateCategoryGuidelines(
  category: WasteCategoryKey,
  payload: {
    description: string;
    disposal_method: string;
    recycling_guidelines: string;
    recommendation_text: string;
    disposal_instructions: string;
  }
): Promise<WasteCategoryInfo> {
  const { data } = await apiClient.put<{ category: WasteCategoryInfo }>(
    `/admin/categories/${category}`,
    payload
  );
  return data.category;
}
