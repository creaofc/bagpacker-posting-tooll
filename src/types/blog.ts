export type PostCategorySlug = "mountains" | "beaches" | "road-trips" | "hidden-places";

export type GalleryRange = "2-3" | "3-5" | "5-7";

export interface ResearchFact {
  id?: string;
  topic?:
    | "identity"
    | "attractions"
    | "seasonality"
    | "transport"
    | "visitor_planning"
    | "food_stay"
    | "nearby_places"
    | string;
  fact?: string;
  claim?: string;
  statement?: string;
  text?: string;
  summary?: string;
  detail?: string;
  verified?: boolean;
  confidence?: number | string;
  source?: string;
  [key: string]: unknown;
}

export interface SeoKeywordObject {
  id?: string;
  query?: string;
  intent?: string;
  topic_group?: string;
  priority?: string;
  [key: string]: unknown;
}

export interface RouteItem {
  origin?: string;
  destination?: string;
  mode?: string;
  distance_km?: number | string;
  duration_minutes?: number | string;
  duration_text?: string;
  provider?: string;
  caveat?: string;
  caveat_notes?: string;
  steps?: Array<{ instruction?: string; notes?: string; [key: string]: unknown }>;
  [key: string]: unknown;
}

export interface RecommendedImage {
  placement?: string;
  is_featured?: boolean;
  recommended_shot?: string;
  seo_alt_text?: string;
  order?: number;
  [key: string]: unknown;
}

export interface GalleryImageSlot {
  url: string;
  alt: string;
  media_id?: number | null;
}

export interface ParsedReachCard {
  air: string;
  train: string;
  road: string;
}

export interface ParsedItineraryDay {
  dayLabel: string;
  title: string;
  description: string;
}

export interface ParsedFaqItem {
  question: string;
  answer: string;
}

export interface ParsedSnapshot {
  bestTime: string;
  nearestHub: string;
  idealDuration: string;
  dailyBudget: string;
}

export interface ParsedGuideContent {
  postId: string;
  category: PostCategorySlug;
  mapQuery: string;
  title: string;
  excerpt: string;
  snapshot: ParsedSnapshot;
  overviewParagraphs: string[];
  reachIntro: string;
  reachCards: ParsedReachCard;
  viewsIntro: string;
  attractionsBullets: string[];
  itineraryDays: ParsedItineraryDay[];
  tipTitle: string;
  tipBody: string;
  faqs: ParsedFaqItem[];
}

export interface System2Media {
  hero_image_url: string;
  hero_media_id?: number | null;
  gallery_range: GalleryRange;
  gallery_images: GalleryImageSlot[];
  formatted_html?: string;
  formatted_at?: string;
  overrides?: Partial<ParsedGuideContent>;
}

export interface WordPressSyncInfo {
  post_id: number;
  post_url: string;
  status: string;
  featured_media_id?: number | null;
  category_id?: number | null;
  tag_ids?: number[];
  tags?: string[];
  synced_at: string;
}

export interface BlogDocument {
  id: string;
  job_id: string;
  exported_at?: string | null;
  source_system?: string;
  system2_status?: string;
  config?: {
    article_type?: string;
    language?: string;
    origin_city?: string;
    target_audience?: string;
  };
  destination?: {
    id?: string;
    canonical_name?: string;
    locality?: string;
    region?: string;
    country?: string;
    latitude?: number | null;
    longitude?: number | null;
    aliases?: string[];
  };
  seo?: {
    slug?: string;
    meta_title?: string;
    meta_description?: string;
    keywords?: Array<string | SeoKeywordObject>;
  };
  article?: {
    title?: string;
    slug?: string;
    excerpt?: string;
    content_with_citations?: string;
    content_clean?: string;
    qa_score?: number | null;
    qa_report?: unknown;
  };
  research?: {
    total_facts?: number;
    verified_facts_count?: number;
    sources?: unknown[];
    facts?: ResearchFact[];
  };
  routes?: RouteItem[];
  images?: RecommendedImage[];
  system2_media?: System2Media;
  system2_tags?: string[];
  wordpress?: WordPressSyncInfo;
}

export interface CatalogPost {
  id: string;
  title: string;
  excerpt: string;
  category: PostCategorySlug;
  categoryLabel: string;
  url: string;
  image: string;
  readTime: string;
}

export interface GlobalTemplateSettings {
  planner_cta: {
    heading: string;
    subtext: string;
    button_text: string;
    button_url: string;
  };
  authenticity_note: {
    heading: string;
    body: string;
  };
  footer_brand: {
    team_name: string;
    powered_by_prefix: string;
    powered_by_name: string;
    powered_by_url: string;
  };
  share_and_social: {
    sidebar_heading: string;
    instagram_url: string;
    facebook_share_base: string;
    youtube_url: string;
    whatsapp_share_base: string;
  };
  more_guides_links: {
    view_all_guides_url: string;
    explore_category_url: string;
    catalog_posts: CatalogPost[];
  };
  updated_at?: string;
}
