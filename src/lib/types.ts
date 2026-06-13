export interface Profile {
  id: string;
  user_id: string | null;
  name: string;
  avatar_url: string;
  bio: string;
  skills_to_teach: string[];
  skills_to_learn: string[];
  rating: number;
  completed_swaps: number;
  availability: string;
  location: string;
  earned_badges: string[];
  total_hours_swapped: number;
  created_at: string;
  updated_at: string;
}

export interface Match {
  id: string;
  user_a_id: string;
  user_b_id: string;
  match_score: number;
  match_type: string;
  status: string;
  created_at: string;
}

export interface Message {
  id: string;
  match_id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  read: boolean;
  created_at: string;
}

export interface Event {
  id: string;
  host_id: string;
  title: string;
  description: string;
  skill_category: string;
  event_date: string;
  max_slots: number;
  current_slots: number;
  registered_user_ids: string[];
  created_at: string;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  condition: string;
}

export interface MatchWithProfile extends Match {
  profile?: Profile;
}
