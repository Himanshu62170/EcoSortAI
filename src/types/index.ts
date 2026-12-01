export type WasteCategoryKey =
  | 'cardboard'
  | 'glass'
  | 'metal'
  | 'paper'
  | 'plastic'
  | 'trash';

export type UserRole = 'user' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface AdminStatus {
  hasAdmin: boolean;
  passcodeConfigured: boolean;
}

export interface WasteCategoryInfo {
  id: number;
  category_name: WasteCategoryKey;
  display_name: string;
  description: string;
  disposal_method: string;
  recycling_guidelines: string;
  recyclable: number;
  bin_label: string;
  updated_at: string;
  recommendation_text: string | null;
  disposal_instructions: string | null;
}

export interface ClassificationResult {
  id: number;
  predicted_category: WasteCategoryKey;
  confidence_score: number;
  probabilities: Record<WasteCategoryKey, number>;
  material_notes: string;
  recommendation_text: string;
  category_details: WasteCategoryInfo | null;
  image_url: string;
  original_filename: string;
  created_at: string;
}

export interface ClassificationRecord {
  id: number;
  user_id: number;
  original_filename: string;
  predicted_category: WasteCategoryKey;
  display_name: string;
  confidence_score: number;
  probabilities: Record<WasteCategoryKey, number>;
  material_notes: string;
  recommendation_text: string;
  disposal_method: string;
  recycling_guidelines: string;
  disposal_instructions: string | null;
  recyclable: boolean;
  bin_label: string;
  image_url: string;
  created_at: string;
}

export interface AnalyticsOverview {
  total_classifications: number;
  most_frequent_category: WasteCategoryKey | null;
  most_frequent_count: number;
  avg_confidence: number;
  min_confidence: number;
  max_confidence: number;
  recyclable_rate: number;
}

export interface CategoryDistributionPoint {
  category: WasteCategoryKey;
  count: number;
  avg_confidence: number;
}

export interface ActivityPoint {
  date: string;
  count: number;
  avg_confidence: number;
}

export interface ImpactTimelinePoint {
  date: string;
  daily_waste_diverted_kg: number;
  daily_co2_saved_kg: number;
  cumulative_waste_diverted_kg: number;
  cumulative_co2_saved_kg: number;
  diverted_items: number;
}

export interface EnvironmentalImpactResponse {
  total_waste_diverted_kg: number;
  total_co2_saved_kg: number;
  diverted_items_count: number;
  timeline: ImpactTimelinePoint[];
}

export interface AdminUserRecord {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
  classification_count: number;
  last_activity: string | null;
}

export interface AdminStatistics {
  total_users: number;
  total_classifications: number;
  avg_confidence: number;
  recyclable_rate: number;
  category_distribution: CategoryDistributionPoint[];
  daily_activity: ActivityPoint[];
}

export interface AdminClassificationFeedItem {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  original_filename: string;
  predicted_category: WasteCategoryKey;
  confidence_score: number;
  material_notes: string;
  recommendation_text: string;
  image_url: string;
  created_at: string;
}
