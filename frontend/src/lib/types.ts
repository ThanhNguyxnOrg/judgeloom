export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type?: string;
}

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  display_name?: string;
  bio?: string;
  rating?: number;
  max_rating?: number;
  is_staff?: boolean;
  is_superuser?: boolean;
  date_joined?: string;
}

export interface UserStats {
  username: string;
  solved_count?: number;
  submission_count?: number;
  accepted_count?: number;
  rating?: number;
  max_rating?: number;
  contests_participated?: number;
  [key: string]: unknown;
}

export interface ProblemListItem {
  code: string;
  name: string;
  points?: number;
  difficulty?: string;
  time_limit?: number;
  memory_limit?: number;
  visibility?: string;
  is_public?: boolean;
  types?: string[];
  tags?: string[];
  solved_count?: number;
  submission_count?: number;
}

export interface ProblemDetail extends ProblemListItem {
  description?: string;
  input_format?: string;
  output_format?: string;
  constraints?: string;
  sample_input?: string;
  sample_output?: string;
  checker_type?: string;
  allowed_languages?: string[];
  created_at?: string;
  updated_at?: string;
}

export interface LanguageItem {
  key: string;
  name: string;
  short_name?: string;
  ace_mode?: string;
  extension?: string;
  common_name?: string;
  is_enabled?: boolean;
}

export interface SubmissionTestCase {
  case_number?: number;
  case_index?: number;
  status?: string;
  result?: string;
  time?: number;
  memory?: number;
  points?: number;
  total?: number;
  feedback?: string;
}

export interface SubmissionItem {
  id: number;
  problem_code?: string;
  problem_name?: string;
  username?: string;
  user_id?: number;
  language_key?: string;
  language_name?: string;
  status?: string;
  result?: string | null;
  points?: number | null;
  time?: number | null;
  memory?: number | null;
  created_at?: string;
  contest_key?: string | null;
  is_public?: boolean;
  is_run?: boolean;
  source_code?: string;
  compiler_output?: string;
  test_cases?: SubmissionTestCase[];
}

export interface SubmissionPage {
  items: SubmissionItem[];
  total?: number;
  count?: number;
  page?: number;
  page_size?: number;
}

export interface ContestItem {
  key: string;
  name: string;
  start_time: string;
  end_time: string;
  format_name?: string;
  visibility?: string;
  is_rated?: boolean;
  is_frozen?: boolean;
  time_limit?: number | null;
  description?: string;
}

export interface ContestProblemItem {
  label: string;
  problem_code: string;
  problem_name?: string;
  points: number;
  order?: number;
}

export interface RankingEntry {
  rank: number;
  user_id: number;
  username: string;
  score: number;
  tiebreaker?: number;
  cumulative_time?: string | number | null;
  format_data?: Record<string, unknown>;
}

export interface RatingHistoryItem {
  contest_key: string;
  contest_name?: string;
  rank?: number;
  rating_before: number;
  rating_after: number;
  delta?: number;
  performance?: number;
  created_at?: string;
}

export interface OrganizationItem {
  slug: string;
  name: string;
  short_name?: string;
  about?: string;
  is_open?: boolean;
  member_count?: number;
}

export interface BlogPostItem {
  slug: string;
  title: string;
  summary?: string;
  content?: string;
  author_username?: string;
  is_published?: boolean;
  created_at?: string;
}

export interface TicketItem {
  id: number;
  title: string;
  body?: string;
  status?: string;
  author_username?: string;
  assignee_username?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface JudgeItem {
  name: string;
  is_online?: boolean;
  is_blocked?: boolean;
  last_ip?: string;
  last_heartbeat?: string | null;
  capabilities?: Record<string, unknown>;
  runtimes?: string[];
}

export interface JudgeMetrics {
  online_judges?: number;
  total_judges?: number;
  queued_jobs?: number;
  running_jobs?: number;
  failed_jobs?: number;
  [key: string]: unknown;
}
