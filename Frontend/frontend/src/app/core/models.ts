export interface User {
  id: string;
  name: string;
  email: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Metrics {
  views: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  reach: number;
  followers_gained: number;
}

export interface Video {
  id: string;
  title: string;
  notes: string;
  filename: string;
  original_filename: string;
  file_size: number;
  metrics: Metrics;
  engagement_rate: number;
  created_at: string;
}

export interface Summary {
  videos: number;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  reach: number;
  followers_gained: number;
  engagement_rate: number;
}

export interface AnalysisResult {
  overall_score: number;
  performance_summary: string;
  what_worked: string[];
  what_didnt_work: string[];
  audience_insights: string[];
  improvements: string[];
  hook_analysis: string;
  content_strategy: string;
  next_steps: string[];
}

export interface HistoryItem {
  id: string;
  type: string;
  video_id?: string;
  video_title?: string;
  topic?: string;
  result: any;
  created_at: string;
}

/* ---------------- Multi-agent campaigns ---------------- */

export type Stage =
  | 'research'
  | 'choose'
  | 'plan'
  | 'create'
  | 'publish'
  | 'monitor';

export interface CampaignInput {
  name: string;
  niche: string;
  goal: string;
  audience: string;
  brand_notes: string;
  language: string;
}

export interface Research {
  niche_summary: string;
  audience_profile: {
    who: string;
    pain_points: string[];
    motivations: string[];
    active_times: string;
  };
  trending_angles: { angle: string; why_it_works: string }[];
  content_pillars: { pillar: string; description: string }[];
  winning_formats: string[];
  competitor_patterns: string[];
  content_gaps: string[];
  risks: string[];
  assumptions: string[];
}

export interface Idea {
  id: string;
  title: string;
  hook: string;
  concept: string;
  format: string;
  cta: string;
  pillar: string;
  score: number;
  reasoning: string;
}

export interface PlanItem {
  id: string;
  day: number;
  title: string;
  angle: string;
  format: string;
  objective: string;
  best_time: string;
  pillar: string;
}

export interface Plan {
  theme: string;
  strategy: string;
  posting_frequency: string;
  items: PlanItem[];
}

export interface Creative {
  script: string;
  on_screen_text: string[];
  shot_list: string[];
  caption: string;
  hashtags: string[];
  cover_text: string;
  image_prompt: string;
  audio_suggestion: string;
}

export interface Post extends PlanItem {
  creative: Creative;
  status: 'draft' | 'published';
  mode: string | null;
  video_url: string | null;
  published_at: string | null;
  permalink: string | null;
  external_id: string | null;
  metrics: Metrics;
  engagement_rate: number;
}

export interface MonitorReport {
  summary: string;
  overall_score: number;
  top_post: string;
  weak_post: string;
  what_worked: string[];
  what_didnt_work: string[];
  audience_signals: string[];
  optimizations: string[];
  next_actions: string[];
  next_cycle_ideas: { title: string; hook: string; why: string }[];
  generated_at?: string;
}

export interface AgentLogEntry {
  agent: string;
  action: string;
  at: string;
  seconds: number;
}

export interface Campaign {
  id: string;
  name: string;
  niche: string;
  goal: string;
  audience: string;
  brand_notes: string;
  language: string;
  platform: string;
  stage: Stage;
  research: Research | null;
  ideas: Idea[];
  recommended_idea_id: string | null;
  chosen_idea_id: string | null;
  plan: Plan | null;
  posts: Post[];
  monitor: MonitorReport | null;
  agent_log: AgentLogEntry[];
  job?: { status: 'running' | 'done' | 'error'; error?: string | null } | null;
  created_at: string;
  updated_at?: string;
}

export interface CampaignSummary {
  id: string;
  name: string;
  niche: string;
  goal: string;
  stage: Stage;
  posts: number;
  published: number;
  created_at: string;
}