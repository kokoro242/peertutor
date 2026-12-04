export type SubjectName = 'Toán' | 'Lý' | 'Hóa' | 'Tiếng Anh' | 'Ngữ văn';
export type GradeLevel = 10 | 11 | 12;

// 1. users
export interface UserAccount {
  id: string;
  full_name: string;
  email: string;
  account_type: 'student' | 'parent' | 'admin';
  school_name: string;
  class_name: string;
  province?: string;
  phone: string;
  is_mentor: boolean;
  package_credits: number;
  last_refunded_booking_id?: string;
}

// 2. topics
export interface Topic {
  id: string;
  subject: SubjectName;
  grade_level: GradeLevel;
  topic_name: string;
  description: string;
}

export type ApprovalStatus = 'approved' | 'pending' | 'rejected';

// 3. mentor_profiles (stored in Firestore; topic_ids hydrated in memory from mentor_topics)
export interface MentorProfileDoc {
  id: string;
  user_id: string;
  full_name?: string;
  school_name?: string;
  class_name?: string;
  province?: string;
  bio?: string;
  achievements?: string;
  zalo_phone: string;
  zoom_link: string;
  proof_image_url: string;
  approval_status: ApprovalStatus;
  rating_avg: number;
  sessions_completed?: number;
}

export interface MentorProfile extends MentorProfileDoc {
  full_name: string;
  school_name: string;
  class_name: string;
  province: string;
  bio: string;
  achievements: string;
  sessions_completed: number;
  topic_ids: string[];
}

// 4. mentor_topics
export interface MentorTopicMapping {
  id: string;
  mentor_id: string;
  topic_id: string;
}

// 5. mentor_availability
export interface MentorSlot {
  id: string;
  mentor_id: string;
  session_date: string;
  day_label?: string;
  start_time: string;
  end_time: string;
  is_available: boolean;
  is_booked: boolean;
  held_until?: string;
  held_by_booking_id?: string;
}

export type BookingStatus =
  | 'pending_payment'
  | 'pending_admin_qr'
  | 'waiting_mentor'
  | 'confirmed'
  | 'rejected'
  | 'completed';

// 6. tutoring_bookings
export interface TutoringBooking {
  id: string;
  topic_id: string;
  mentor_id: string;
  mentor_user_id?: string;
  mentee_id: string;
  mentee_name?: string;
  mentee_class?: string;
  mentee_school?: string;
  mentee_province?: string;
  slot_id: string;
  slot_label?: string;
  payment_type: 'qr_single' | 'package';
  voucher_code: string;
  total_price: number;
  mentor_payout: number;
  web_fee: number;
  zalo_notified_at: string;
  confirm_token: string;
  status: BookingStatus;
  thank_you_note: string;
  thank_you_created_at?: string;
  hold_expires_at?: string;
  credit_refunded?: boolean;
  refund_notice?: string;
  created_at?: string;
}

export interface PackagePlan {
  id: string;
  name: string;
  credits_count: number;
  price: number;
  price_per_session: number;
  savings: number;
  audience: string;
  description: string;
  featured?: boolean;
}

// 7. package_orders
export interface PackageOrder {
  id: string;
  buyer_id: string;
  buyer_name?: string;
  buyer_phone?: string;
  package_id?: string;
  package_name: string;
  credits_count: number;
  amount_paid: number;
  payment_code: string;
  status: 'pending_qr' | 'confirmed';
  created_at?: string;
}

export interface QuizQuestion {
  id: string;
  category_label: string;
  question_text: string;
  options: [string, string, string, string];
  correct_index: number;
  short_explanation: string;
  linked_topic_id?: string;
}

// 8. daily_quizzes
export interface DailyQuiz {
  id: string;
  quiz_date: string;
  grade_level: GradeLevel;
  questions: [QuizQuestion, QuizQuestion, QuizQuestion];
}

// 9. user_study_stats
export interface UserStudyStats {
  user_id: string;
  school_name: string;
  province: string;
  current_streak: number;
  longest_streak: number;
  study_coins: number;
  pomodoro_minutes: number;
  last_quiz_date: string;
  active_voucher_code: string;
  voucher_used?: boolean;
  quiz_to_booking_clicks?: number;
}

// 10. study_goals_feed
export interface StudyGoalFeedItem {
  id: string;
  user_id: string;
  display_label: string;
  goal_preset: string;
  created_at: string;
}

export interface PeerChillChannel {
  id: string;
  name: string;
  description: string;
  base_freq: number;
}

// 11. site_settings
export interface SiteSettingDoc {
  id: string;
  section_key: string;
  content_data: Record<string, unknown>;
  updated_by: string;
  updated_at: string;
}

export interface SiteSettings {
  home_hero: {
    title: string;
    subtitle: string;
    announcement_banner: string;
    primary_cta: string;
    footer_contact: string;
  };
  pricing_config: {
    single_price: number;
    mentor_payout: number;
    web_fee: number;
    voucher_discount: number;
    coins_per_voucher: number;
    bank_code: string;
    bank_name: string;
    bank_account: string;
    bank_owner: string;
  };
  package_list: PackagePlan[];
  peerchill_audio: PeerChillChannel[];
  goal_presets: string[];
  quiz_open_hour: string;
  zalo_template: string;
}

export interface LeaderboardEntry {
  id: string;
  student_label: string;
  school_name: string;
  province: string;
  streak: number;
  coins: number;
  is_current_user?: boolean;
}

export interface PeerTutorStore {
  currentUser: UserAccount | null;
  topics: Topic[];
  mentors: MentorProfile[];
  mentorTopics: MentorTopicMapping[];
  slots: MentorSlot[];
  bookings: TutoringBooking[];
  packageOrders: PackageOrder[];
  dailyQuizzes: DailyQuiz[];
  studyStats: UserStudyStats;
  leaderboard: LeaderboardEntry[];
  studyGoalsFeed: StudyGoalFeedItem[];
  siteSettings: SiteSettings;
}
