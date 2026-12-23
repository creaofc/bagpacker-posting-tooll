import { CatalogPost, GlobalTemplateSettings, PostCategorySlug } from "@/types/blog";

export const CATEGORY_LABELS: Record<PostCategorySlug, string> = {
  mountains: "Mountains",
  beaches: "Beaches",
  "road-trips": "Road Trips",
  "hidden-places": "Hidden Places",
};

export const DEFAULT_CATALOG_POSTS: CatalogPost[] = [
  {
    id: "guide-spiti-valley",
    title: "Spiti Valley High-Altitude Road Trip & Monastery Trail",
    excerpt:
      "Cross dramatic mountain passes, ancient cliffside monasteries, and remote Himalayan villages from Shimla to Kaza.",
    category: "mountains",
    categoryLabel: "Mountains",
    url: "https://bagpacker.in/travel-guides/",
    image:
      "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=900&q=80",
    readTime: "8 min read",
  },
  {
    id: "guide-gokarna-coast",
    title: "Gokarna Coastal Trek: Om Beach to Paradise Cove",
    excerpt:
      "Walk cliffside trails linking golden coves, laid-back cafes, and quiet Arabian Sea sunsets in coastal Karnataka.",
    category: "beaches",
    categoryLabel: "Beaches",
    url: "https://bagpacker.in/travel-guides/",
    image:
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80",
    readTime: "6 min read",
  },
  {
    id: "guide-leh-manali",
    title: "Manali to Leh Highway: Passes, Stays & Acclimatization",
    excerpt:
      "Navigate Baralacha La, Sarchu plains, and Pangong routes with practical fuel stops and elevation pacing.",
    category: "road-trips",
    categoryLabel: "Road Trips",
    url: "https://bagpacker.in/travel-guides/",
    image:
      "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=900&q=80",
    readTime: "9 min read",
  },
  {
    id: "guide-ziro-valley",
    title: "Ziro Valley Hidden Trails & Apatani Village Stays",
    excerpt:
      "Explore pine-covered hills, terraced paddy fields, and slow cultural homestays tucked away in Arunachal Pradesh.",
    category: "hidden-places",
    categoryLabel: "Hidden Places",
    url: "https://bagpacker.in/travel-guides/",
    image:
      "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=80",
    readTime: "7 min read",
  },
  {
    id: "guide-varkala-cliffs",
    title: "Varkala Laterite Cliffs, Surfing & Quiet Backwaters",
    excerpt:
      "Pair early-morning cliff walks and coastal yoga spots with peaceful canoe rides along nearby Kappil backwaters.",
    category: "beaches",
    categoryLabel: "Beaches",
    url: "https://bagpacker.in/travel-guides/",
    image:
      "https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=900&q=80",
    readTime: "6 min read",
  },
  {
    id: "guide-tirthan-valley",
    title: "Tirthan Valley Slow Escape & Great Himalayan National Park",
    excerpt:
      "Riverside wooden cabins, forest waterfall hikes, and trout-stream villages far from crowded hill stations.",
    category: "mountains",
    categoryLabel: "Mountains",
    url: "https://bagpacker.in/travel-guides/",
    image:
      "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=900&q=80",
    readTime: "7 min read",
  },
  {
    id: "guide-konkan-drive",
    title: "Konkan Coastal Highway: Alibaug to Tarkarli Road Guide",
    excerpt:
      "Ferry crossings, sea forts, Malvani seafood stops, and empty palm-lined beaches along Maharashtra's coast.",
    category: "road-trips",
    categoryLabel: "Road Trips",
    url: "https://bagpacker.in/travel-guides/",
    image:
      "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=900&q=80",
    readTime: "8 min read",
  },
];

export const DEFAULT_GLOBAL_SETTINGS: GlobalTemplateSettings = {
  planner_cta: {
    heading: "Want a Custom Day-by-Day Route for Your Dates?",
    subtext:
      "Use our free Trip Planner to customize budget style, duration, and packing checklist.",
    button_text: "Open Trip Planner →",
    button_url: "https://bagpacker.in/trip-planner/",
  },
  authenticity_note: {
    heading: "Written From Real Self-Exploration",
    body: "This guide is crafted from real on-ground exploration, personal travel experience, and verified local routes—not generic copy. Every transit connection, viewpoint, and practical tip shared here reflects authentic, first-hand travel insights to help you explore with confidence.",
  },
  footer_brand: {
    team_name: "Team BagPacker",
    powered_by_prefix: "Powered by ",
    powered_by_name: "Creā Space",
    powered_by_url: "https://creaspace.in",
  },
  share_and_social: {
    sidebar_heading: "Share This Guide",
    instagram_url: "https://www.instagram.com/",
    facebook_share_base: "https://www.facebook.com/sharer/sharer.php?u=",
    youtube_url: "https://www.youtube.com/",
    whatsapp_share_base: "https://api.whatsapp.com/send?text=",
  },
  more_guides_links: {
    view_all_guides_url: "https://bagpacker.in/travel-guides/",
    explore_category_url: "https://bagpacker.in/travel-guides/",
    catalog_posts: DEFAULT_CATALOG_POSTS,
  },
};
