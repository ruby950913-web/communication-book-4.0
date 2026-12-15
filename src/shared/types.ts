export type StaffRole = 'director' | 'nurse' | 'caregiver';

export interface Elder {
  id: number;
  name: string;
  gender: string;
  birth_date: string;
  case_no: string;
  care_level: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  family_relationship: string;
  line_user_id: string | null;
  avatar: string;
  chronic_diseases: string;
  service_start_date: string;
  dietary_notes: string;
  care_notes: string;
  notes: string;
  status: 'active' | 'inactive';
  updated_at?: string;
}

export interface StaffMember {
  id: number;
  name: string;
  role: StaffRole;
  role_title: string;
  username: string;
  avatar: string;
  phone: string;
  authorized_elder_ids: number[] | null;
  is_active: number;
}

export interface CareLog {
  id: number;
  elder_id: number;
  elder_name?: string;
  case_no?: string;
  elder_avatar?: string;
  care_level?: string;
  date: string;
  attendance_status: string;
  arrival_time: string;
  departure_time: string;
  temperature: number | null;
  systolic: number | null;
  diastolic: number | null;
  pulse: number | null;
  blood_sugar: number | null;
  meal_breakfast: string;
  meal_lunch: string;
  meal_snack: string;
  water_intake: number;
  toilet_record: string;
  nap_status: string;
  medication_status: string;
  activity_name: string;
  mood_status: string;
  mental_status: string;
  physical_observation: string;
  activity_photos: string[];
  caregiver_note: string;
  caregiver_note_raw: string;
  ai_organized_note: string;
  ai_confirmed: number;
  nurse_note: string;
  recorded_by: string;
  review_status: 'draft' | 'submitted' | 'approved';
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  updated_at?: string | null;
}

export interface Consultation {
  id: number;
  elder_id: number;
  elder_name?: string;
  case_no?: string;
  care_level?: string;
  elder_avatar?: string;
  chronic_diseases?: string;
  target_role: 'nurse' | 'director';
  category: string;
  title: string;
  status: 'waiting' | 'in_progress' | 'resolved';
  created_by_name: string;
  contact_phone: string;
  created_at: string;
  last_reply_at?: string | null;
  assigned_staff_id?: number | null;
  latest_message?: string | null;
  message_count?: number;
  unread_by_staff_count?: number;
}

export interface ConsultationMessage {
  id: number;
  consultation_id: number;
  sender_type: 'family' | 'nurse' | 'director' | 'caregiver';
  sender_name: string;
  message: string;
  created_at: string;
  is_read: number;
}

export interface Announcement {
  id: number;
  title: string;
  category: string;
  content: string;
  is_pinned: number;
  published_at: string;
  author_name?: string;
}

export interface SecurePhoto {
  id: number;
  elder_id: number;
  elder_name?: string;
  date: string;
  caption: string;
  activity_type: string;
  uploaded_by_name: string;
  created_at: string;
  signed_url?: string;
}

export interface AuditLog {
  id: number;
  actor_type: string;
  actor_id: number | null;
  actor_name: string;
  actor_role: string;
  action: string;
  target_type: string;
  target_id: string;
  detail: string;
  created_at: string;
}

export interface DashboardStats {
  waiting_nurse_count: number;
  waiting_director_count: number;
  total_resolved_count: number;
  total_elders: number;
  today_logs_completed: number;
  today_logs_pending: number;
  today_consultations_count: number;
  today_date: string;
}

export interface AuthSession {
  actorType: 'staff' | 'family';
  token: string;
  staff?: StaffMember;
  family?: {
    line_user_id: string;
    display_name: string;
    elders: Elder[];
  };
}
