export type AccountType = 'reviewer' | 'instructor' | 'both' | 'admin';
export type SubscriptionTier = 'free' | 'basic' | 'premium';
export type InstructorStatus = 'pending' | 'approved' | 'rejected';
export type BadgeType =
  | 'prolific_10'
  | 'prolific_25'
  | 'prolific_50'
  | 'verified_purchaser'
  | 'helpful_reviewer';

export interface Profile {
  id: string;
  username: string;
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  account_type: AccountType;
  is_admin: boolean;
  created_at: string;
}

export interface Instructor {
  id: string;
  name: string;
  slug: string;
  bio: string | null;
  category: string;
  profile_image_url: string | null;
  website: string | null;
  created_by: string | null;
  is_claimed: boolean;
  verified_at: string | null;
  account_status: InstructorStatus;
  subscription_tier: SubscriptionTier;
  created_at: string;
}

export interface InstructorPage {
  instructor_id: string;
  background_color: string | null;
  background_image_url: string | null;
  custom_bio: string | null;
  layout_style: string | null;
  cta_label: string | null;
  cta_url: string | null;
  updated_at: string;
}

export interface InstructorSocialLink {
  id: string;
  instructor_id: string;
  platform: string;
  profile_url: string;
  display_name: string | null;
}

export interface InstructorLink {
  id: string;
  instructor_id: string;
  link_url: string;
  link_title: string;
  link_type: string | null;
  click_count: number;
  created_at: string;
}

export interface Course {
  id: string;
  instructor_id: string;
  title: string;
  description: string | null;
  price: number | null;
  platform: string | null;
  url: string | null;
  created_at: string;
}

export interface Review {
  id: string;
  rating: number;
  content: string;
  reviewer_id: string;
  instructor_id: string;
  is_verified_purchase: boolean;
  is_featured: boolean;
  helpful_count: number;
  created_at: string;
}

export interface ReviewWithReviewer extends Review {
  reviewer: Pick<Profile, 'username' | 'avatar_url' | 'full_name'> | null;
}

export interface ReviewResponse {
  id: string;
  review_id: string;
  instructor_id: string;
  response_text: string;
  created_at: string;
}

export interface PendingInstructor {
  id: string;
  email: string;
  name: string;
  bio: string | null;
  category: string;
  website: string | null;
  profile_image_url: string | null;
  submitted_by: string | null;
  status: InstructorStatus;
  admin_notes: string | null;
  submission_date: string;
}

export interface ReviewerBadge {
  id: string;
  reviewer_id: string;
  badge_type: BadgeType;
  earned_date: string;
}

export const CATEGORIES = [
  'Fitness',
  'Sales',
  'Marketing',
  'Mindset',
  'Coding',
  'Business',
  'Design',
  'Writing',
  'Other',
] as const;

export type Category = (typeof CATEGORIES)[number];
