export interface UserProfile {
  display_name: string
  avatar: string | null
  avatar_url: string
  avatar_display: string
  bio: string
  location: string
  interests: string[]
  is_public_profile: boolean
  show_completed_only: boolean
  dream_of_the_month: number | null
}

export interface UserPreference {
  theme_mode: 'light' | 'dark'
  pastel_theme: 'blush' | 'lavender' | 'sage' | 'peach'
  email_reminders: boolean
  notify_upcoming_dates: boolean
  notify_achievements: boolean
  notify_monthly_summary: boolean
  notify_shared_updates: boolean
  onboarding_completed: boolean
}

export interface User {
  id: number
  email: string
  username: string
  role: 'user' | 'admin'
  is_email_verified: boolean
  is_active: boolean
  created_at: string
  profile: UserProfile
  preferences: UserPreference
}

export interface Category {
  id: number
  owner: number | null
  name: string
  slug: string
  description: string
  cover_image_url: string
  cover_display: string
  icon: string
  colour: string
  is_default: boolean
  is_visible: boolean
  dreams_count: number
  completed_count: number
  completion_percentage: number
}

export interface Tag {
  id: number
  name: string
}

export interface BucketList {
  id: number
  title: string
  description: string
  cover_image_url: string
  cover_display: string
  is_default: boolean
  is_archived: boolean
  items_count: number
  completed_count: number
  completion_percentage: number
  created_at: string
}

export interface BucketListItem {
  id: number
  bucket_list: number
  bucket_list_title: string
  category: number | null
  category_detail: Category | null
  title: string
  description: string
  cover_image_url: string
  cover_display: string
  status: 'pending' | 'in_progress' | 'completed'
  priority: 'low' | 'medium' | 'high' | 'dream'
  target_date: string | null
  location: string
  estimated_budget: string | null
  actual_expenditure: string | null
  personal_notes: string
  tags_detail: Tag[]
  is_favourite: boolean
  is_archived: boolean
  sort_order: number
  completion_date: string | null
  created_at: string
  updated_at: string
}

export interface AchievementItem {
  id: number
  code: string
  title: string
  description: string
  icon: string
  colour: string
  threshold: number
  is_unlocked: boolean
  unlocked_at: string | null
  progress_current: number
  progress_target: number
  progress_percentage: number
}

export interface InspirationCollection {
  id: number
  title: string
  slug: string
  description: string
  cover_display: string
  is_featured: boolean
  is_seasonal: boolean
  season_tag: string
  ideas_count: number
}

export interface InspirationIdea {
  id: number
  title: string
  description: string
  category: number | null
  category_detail: Category | null
  collection: number | null
  collection_title: string | null
  cover_display: string
  location: string
  estimated_budget: string | null
  is_featured: boolean
  is_trending: boolean
  is_editors_pick: boolean
  likes_count: number
  is_liked: boolean
  is_saved: boolean
}

export interface SavedIdea {
  id: number
  idea: number | null
  idea_detail: InspirationIdea | null
  custom_title: string
  custom_notes: string
  collection_name: string
  category: number | null
  category_detail: Category | null
  location: string
  image_url: string
  created_at: string
}

export interface CalendarEvent {
  id: number
  bucket_list_item: number | null
  bucket_list_item_title: string | null
  category: number | null
  category_detail: Category | null
  title: string
  description: string
  start_datetime: string
  end_datetime: string | null
  all_day: boolean
  reminder_minutes_before: number | null
  is_completed: boolean
  location: string
  colour: string
}

export interface TravelDestination {
  id: number
  travel_plan: number
  name: string
  country: string
  city: string
  arrival_date: string | null
  departure_date: string | null
  notes: string
  latitude: number | null
  longitude: number | null
  sort_order: number
}

export interface TravelActivity {
  id: number
  travel_plan: number
  destination: number | null
  title: string
  day_number: number
  scheduled_time: string
  location: string
  notes: string
  is_completed: boolean
  estimated_cost: string | null
}

export interface TravelPackingItem {
  id: number
  travel_plan: number
  item_name: string
  category: string
  quantity: number
  is_packed: boolean
}

export interface TravelPhoto {
  id: number
  travel_plan: number
  image_display: string
  caption: string
}

export interface TravelPlan {
  id: number
  bucket_list_item: number | null
  title: string
  destination_name: string
  country: string
  city: string
  start_date: string | null
  end_date: string | null
  companions: string
  estimated_budget: string | null
  accommodation_details: string
  travel_notes: string
  cover_image_url: string
  cover_display: string
  latitude: number | null
  longitude: number | null
  destinations: TravelDestination[]
  activities: TravelActivity[]
  packing_items: TravelPackingItem[]
  photos: TravelPhoto[]
  created_at: string
}

export interface MemoryPhoto {
  id: number
  memory: number
  image_display: string
  caption: string
  sort_order: number
}

export interface Memory {
  id: number
  bucket_list_item: number | null
  bucket_list_item_title: string | null
  title: string
  caption: string
  description: string
  reflection: string
  memory_date: string | null
  location: string
  mood: string
  is_favourite: boolean
  is_public: boolean
  photos: MemoryPhoto[]
  created_at: string
}

export interface SharedList {
  id: number
  bucket_list: number
  bucket_list_title: string
  share_token: string
  visibility: 'private' | 'unlisted' | 'public'
  title_override: string
  show_budget: boolean
  show_notes: boolean
  show_memories: boolean
  views_count: number
  items_count: number
  completed_count: number
}

export interface NotificationItem {
  id: number
  notification_type: string
  title: string
  message: string
  link: string
  is_read: boolean
  created_at: string
}
