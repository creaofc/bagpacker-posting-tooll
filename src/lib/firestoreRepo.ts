import { DEFAULT_CATALOG_POSTS, DEFAULT_GLOBAL_SETTINGS, CATEGORY_LABELS } from "@/lib/defaults";
import { getFirestoreDb } from "@/lib/firebaseAdmin";
import { BlogDocument, CatalogPost, GlobalTemplateSettings, PostCategorySlug, System2Media, WordPressSyncInfo } from "@/types/blog";

const BLOGS_COLLECTION = "bagpacker_generated_blogs";
const SETTINGS_COLLECTION = "bagpacker_template_settings";
const GLOBAL_DOC_ID = "global";

function serializeFirestoreValue(val: unknown): unknown {
  if (val === null || val === undefined) return val;
  if (typeof val === "object" && "toDate" in (val as Record<string, unknown>)) {
    const d = (val as { toDate: () => Date }).toDate();
    return d.toISOString();
  }
  if (Array.isArray(val)) {
    return val.map(serializeFirestoreValue);
  }
  if (typeof val === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      out[k] = serializeFirestoreValue(v);
    }
    return out;
  }
  return val;
}

export function inferCategoryQuick(doc: Partial<BlogDocument>): PostCategorySlug {
  const overrideCat = doc.system2_media?.overrides?.category;
  if (overrideCat && overrideCat in CATEGORY_LABELS) {
    return overrideCat;
  }
  const keywordStrings = (doc.seo?.keywords ?? []).map((k) =>
    typeof k === "string" ? k : String(k?.query ?? "")
  );
  const haystack = [
    doc.destination?.canonical_name,
    doc.destination?.locality,
    doc.destination?.region,
    doc.article?.title,
    ...keywordStrings,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (/(beach|coast|cove|island|sea|shore|gokarna|varkala|goa|andaman)/.test(haystack)) {
    return "beaches";
  }
  if (/(road trip|highway|drive|pass|circuit|konkan|leh|spiti)/.test(haystack)) {
    return "road-trips";
  }
  if (/(hidden|offbeat|secret|untouched|hamlet|ziro|remote|ruins|heritage|unesco|hampi)/.test(haystack)) {
    return "hidden-places";
  }
  return "mountains";
}

export async function listGeneratedBlogs(): Promise<BlogDocument[]> {
  const db = getFirestoreDb();
  const snap = await db.collection(BLOGS_COLLECTION).get();
  const docs: BlogDocument[] = snap.docs.map((doc) => {
    const data = serializeFirestoreValue(doc.data()) as Omit<BlogDocument, "id">;
    return {
      ...data,
      id: doc.id,
      job_id: data.job_id || doc.id,
    };
  });

  docs.sort((a, b) => {
    const da = a.exported_at ? new Date(a.exported_at).getTime() : 0;
    const dbTime = b.exported_at ? new Date(b.exported_at).getTime() : 0;
    return dbTime - da;
  });

  return docs;
}

export async function getBlogById(id: string): Promise<BlogDocument | null> {
  const db = getFirestoreDb();
  const docRef = db.collection(BLOGS_COLLECTION).doc(id);
  const snap = await docRef.get();
  if (!snap.exists) return null;
  const data = serializeFirestoreValue(snap.data()) as Omit<BlogDocument, "id">;
  return {
    ...data,
    id: snap.id,
    job_id: data.job_id || snap.id,
  };
}

export async function updateBlogMedia(
  id: string,
  system2Media: System2Media,
  system2Status = "formatted",
  system2Tags?: string[]
): Promise<void> {
  const db = getFirestoreDb();
  const payload: Record<string, unknown> = {
    system2_status: system2Status,
    system2_media: {
      ...system2Media,
      formatted_at: new Date().toISOString(),
    },
  };
  if (Array.isArray(system2Tags)) {
    payload.system2_tags = system2Tags;
  }
  await db.collection(BLOGS_COLLECTION).doc(id).set(payload, { merge: true });
}

export async function updateBlogWordPress(
  id: string,
  wordpress: WordPressSyncInfo,
  system2Status: "published" | "wp_draft",
  system2Tags?: string[]
): Promise<void> {
  const db = getFirestoreDb();
  const payload: Record<string, unknown> = {
    system2_status: system2Status,
    wordpress,
  };
  if (Array.isArray(system2Tags)) {
    payload.system2_tags = system2Tags;
  }
  await db.collection(BLOGS_COLLECTION).doc(id).set(payload, { merge: true });
}

export async function getGlobalSettings(): Promise<GlobalTemplateSettings> {
  const db = getFirestoreDb();
  const docRef = db.collection(SETTINGS_COLLECTION).doc(GLOBAL_DOC_ID);
  const snap = await docRef.get();

  if (!snap.exists) {
    await docRef.set({
      ...DEFAULT_GLOBAL_SETTINGS,
      updated_at: new Date().toISOString(),
    });
    return DEFAULT_GLOBAL_SETTINGS;
  }

  const raw = serializeFirestoreValue(snap.data()) as Partial<GlobalTemplateSettings>;
  return {
    planner_cta: {
      ...DEFAULT_GLOBAL_SETTINGS.planner_cta,
      ...(raw.planner_cta ?? {}),
    },
    authenticity_note: {
      ...DEFAULT_GLOBAL_SETTINGS.authenticity_note,
      ...(raw.authenticity_note ?? {}),
    },
    footer_brand: {
      ...DEFAULT_GLOBAL_SETTINGS.footer_brand,
      ...(raw.footer_brand ?? {}),
    },
    share_and_social: {
      ...DEFAULT_GLOBAL_SETTINGS.share_and_social,
      ...(raw.share_and_social ?? {}),
    },
    more_guides_links: {
      ...DEFAULT_GLOBAL_SETTINGS.more_guides_links,
      ...(raw.more_guides_links ?? {}),
      catalog_posts:
        raw.more_guides_links?.catalog_posts && raw.more_guides_links.catalog_posts.length > 0
          ? raw.more_guides_links.catalog_posts
          : DEFAULT_CATALOG_POSTS,
    },
    updated_at: raw.updated_at,
  };
}

export async function saveGlobalSettings(
  settings: GlobalTemplateSettings
): Promise<GlobalTemplateSettings> {
  const db = getFirestoreDb();
  const payload: GlobalTemplateSettings = {
    ...settings,
    updated_at: new Date().toISOString(),
  };
  await db.collection(SETTINGS_COLLECTION).doc(GLOBAL_DOC_ID).set(payload, { merge: true });
  return payload;
}

export function mergeCatalogWithBlogs(
  baseCatalog: CatalogPost[],
  blogs: BlogDocument[],
  viewAllUrl: string
): CatalogPost[] {
  const seenIds = new Set<string>();
  const combined: CatalogPost[] = [];

  for (const blog of blogs) {
    const slug = blog.seo?.slug || blog.article?.slug || blog.destination?.locality?.toLowerCase() || blog.id;
    const postId = `guide-${slug}`;
    if (seenIds.has(postId)) continue;
    const category = inferCategoryQuick(blog);
    const heroImg = blog.system2_media?.hero_image_url?.trim();
    if (
      !heroImg &&
      blog.system2_status !== "formatted" &&
      blog.system2_status !== "published" &&
      blog.system2_status !== "wp_draft"
    ) {
      // Only enrich with formatted/media-ready blogs, or fall back to catalog defaults
      continue;
    }
    seenIds.add(postId);
    combined.push({
      id: postId,
      title: blog.system2_media?.overrides?.title || blog.article?.title || blog.destination?.canonical_name || "Travel Guide",
      excerpt:
        blog.system2_media?.overrides?.excerpt ||
        blog.seo?.meta_description ||
        blog.article?.excerpt ||
        "",
      category,
      categoryLabel: CATEGORY_LABELS[category],
      url: blog.wordpress?.post_url || viewAllUrl || "https://bagpacker.in/travel-guides/",
      image:
        heroImg ||
        DEFAULT_CATALOG_POSTS.find((p) => p.category === category)?.image ||
        DEFAULT_CATALOG_POSTS[0].image,
      readTime: "7 min read",
    });
  }

  for (const item of baseCatalog) {
    if (!seenIds.has(item.id)) {
      seenIds.add(item.id);
      combined.push(item);
    }
  }

  return combined;
}
