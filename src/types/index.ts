export type Profile = {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  organization: string | null;
  created_at: string;
};

export type ResearchCategory = {
  id: string;
  slug: string;
  name: string;
  description: string;
  color: string;
};

export type ResearchPublication = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  research_question: string | null;
  region: string | null;
  dataset_sources: string[];
  methodology: string | null;
  analysis_period: string | null;
  results: string | null;
  limitations: string | null;
  author: string;
  published_at: string;
  is_sample: boolean;
  category_slug: string | null;
};

export type SavedObservation = {
  id: string;
  user_id: string;
  title: string;
  category_slug: string | null;
  region_name: string;
  lat: number;
  lon: number;
  start_date: string;
  end_date: string;
  source: string;
  parameters: Record<string, unknown>;
  result_summary: Record<string, unknown>;
  created_at: string;
};

export type SavedLocation = {
  id: string;
  user_id: string;
  name: string;
  lat: number;
  lon: number;
  notes: string | null;
  created_at: string;
};

export type Favorite = {
  id: string;
  user_id: string;
  publication_id: string;
  created_at: string;
};
