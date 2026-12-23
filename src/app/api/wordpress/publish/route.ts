import dns from "node:dns";
import { NextRequest, NextResponse } from "next/server";
import { CATEGORY_LABELS } from "@/lib/defaults";
import { buildElementorFullWidthHtmlPayload } from "@/lib/elementorBuilder";
import {
  getBlogById,
  getGlobalSettings,
  listGeneratedBlogs,
  mergeCatalogWithBlogs,
  updateBlogMedia,
  updateBlogWordPress,
} from "@/lib/firestoreRepo";
import {
  buildInitialMediaState,
  buildInitialTagsState,
  parseGuideDocument,
} from "@/lib/guideParser";
import { compileBlogHtml } from "@/lib/templateCompiler";
import { getWordPressConfig, wpFetch } from "@/lib/wordpress";
import {
  GalleryImageSlot,
  GalleryRange,
  PostCategorySlug,
  System2Media,
} from "@/types/blog";

dns.setDefaultResultOrder("ipv4first");

export const dynamic = "force-dynamic";

interface PublishMediaInput {
  hero_image_url?: string;
  hero_media_id?: number | null;
  gallery_range?: GalleryRange;
  gallery_images?: GalleryImageSlot[];
}

interface PublishRequestBody {
  guide_id?: string;
  wp_post_id?: number | null;
  publish_status?: "draft" | "publish";
  featured_media_id?: number | null;
  category_slug?: PostCategorySlug;
  tags?: string[];
  media?: PublishMediaInput;
}

function decodeBasicEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&#038;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'");
}

function toTermSlug(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function isValidHttpsUrl(url: string): boolean {
  return /^https:\/\/[^\s/$.?#].[^\s]*$/i.test(url.trim());
}

async function resolveOrCreateWordPressCategory(
  baseUrl: string,
  authHeader: string,
  categorySlug: PostCategorySlug,
  warnings: string[]
): Promise<number | null> {
  const categoryName = CATEGORY_LABELS[categorySlug] || "Mountains";
  try {
    const getRes = await wpFetch(
      `${baseUrl}/wp-json/wp/v2/categories?slug=${encodeURIComponent(categorySlug)}`,
      {
        method: "GET",
        headers: { Authorization: authHeader },
      }
    );
    if (getRes.ok) {
      const existing = (await getRes.json()) as Array<{ id?: number }>;
      if (Array.isArray(existing) && existing.length > 0 && typeof existing[0]?.id === "number") {
        return existing[0].id;
      }
    }

    const createRes = await wpFetch(`${baseUrl}/wp-json/wp/v2/categories`, {
      method: "POST",
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: categoryName,
        slug: categorySlug,
      }),
    });
    const created = (await createRes.json()) as {
      id?: number;
      code?: string;
      message?: string;
      data?: { term_id?: number };
    };
    if (createRes.ok && typeof created.id === "number") {
      return created.id;
    }
    if (typeof created.data?.term_id === "number") {
      return created.data.term_id;
    }
    warnings.push(
      `Category "${categoryName}" (${categorySlug}) could not be resolved: ${
        created.message || `HTTP ${createRes.status}`
      }`
    );
    return null;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn("Failed to resolve/create WordPress category:", err);
    warnings.push(`Category "${categoryName}" failed to resolve: ${msg}`);
    return null;
  }
}

async function resolveOrCreateWordPressTags(
  baseUrl: string,
  authHeader: string,
  tagNames: string[],
  warnings: string[]
): Promise<number[]> {
  const tagIds: number[] = [];
  const seenIds = new Set<number>();

  // Deduplicate and trim before calling WordPress
  const dedupedNames = Array.from(
    new Map(
      tagNames
        .map((t) => String(t).replace(/\s+/g, " ").trim())
        .filter(Boolean)
        .map((t) => [t.toLowerCase(), t])
    ).values()
  );

  for (const tagName of dedupedNames) {
    const expectedSlug = toTermSlug(tagName);
    try {
      const searchRes = await wpFetch(
        `${baseUrl}/wp-json/wp/v2/tags?search=${encodeURIComponent(tagName)}&per_page=100`,
        {
          method: "GET",
          headers: { Authorization: authHeader },
        }
      );

      let matchedId: number | null = null;
      if (searchRes.ok) {
        const list = (await searchRes.json()) as Array<{
          id?: number;
          name?: string;
          slug?: string;
        }>;
        if (Array.isArray(list)) {
          const exact = list.find(
            (item) =>
              typeof item.id === "number" &&
              ((typeof item.slug === "string" &&
                expectedSlug &&
                item.slug.toLowerCase() === expectedSlug) ||
                (typeof item.name === "string" &&
                  decodeBasicEntities(item.name).trim().toLowerCase() ===
                    tagName.toLowerCase()))
          );
          if (exact && typeof exact.id === "number") {
            matchedId = exact.id;
          }
        }
      }

      // Also check direct slug lookup if search didn't catch it
      if (matchedId === null && expectedSlug) {
        const slugRes = await wpFetch(
          `${baseUrl}/wp-json/wp/v2/tags?slug=${encodeURIComponent(expectedSlug)}`,
          {
            method: "GET",
            headers: { Authorization: authHeader },
          }
        );
        if (slugRes.ok) {
          const slugList = (await slugRes.json()) as Array<{ id?: number }>;
          if (Array.isArray(slugList) && slugList.length > 0 && typeof slugList[0]?.id === "number") {
            matchedId = slugList[0].id;
          }
        }
      }

      if (matchedId === null) {
        const createRes = await wpFetch(`${baseUrl}/wp-json/wp/v2/tags`, {
          method: "POST",
          headers: {
            Authorization: authHeader,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: tagName,
            ...(expectedSlug ? { slug: expectedSlug } : {}),
          }),
        });
        const created = (await createRes.json()) as {
          id?: number;
          code?: string;
          message?: string;
          data?: { term_id?: number };
        };
        if (createRes.ok && typeof created.id === "number") {
          matchedId = created.id;
        } else if (
          (created.code === "term_exists" || createRes.status === 400) &&
          typeof created.data?.term_id === "number"
        ) {
          matchedId = Number(created.data.term_id);
        } else {
          warnings.push(
            `Tag "${tagName}" could not be created: ${
              created.message || `HTTP ${createRes.status}`
            }`
          );
        }
      }

      if (matchedId !== null && !seenIds.has(matchedId)) {
        seenIds.add(matchedId);
        tagIds.push(matchedId);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`Failed to resolve/create WordPress tag "${tagName}":`, err);
      warnings.push(`Tag "${tagName}" failed to resolve: ${msg}`);
    }
  }

  return tagIds;
}

export async function POST(request: NextRequest) {
  try {
    const { baseUrl, authHeader } = getWordPressConfig();
    const body = (await request.json()) as PublishRequestBody;

    const guideId = (body.guide_id || "").trim();
    if (!guideId) {
      return NextResponse.json({ error: "guide_id is required." }, { status: 400 });
    }

    const publishStatus: "draft" | "publish" =
      body.publish_status === "publish" ? "publish" : "draft";

    const [blog, settings, allBlogs] = await Promise.all([
      getBlogById(guideId),
      getGlobalSettings(),
      listGeneratedBlogs(),
    ]);

    if (!blog) {
      return NextResponse.json({ error: "Guide not found in Firestore." }, { status: 404 });
    }

    const parsed = parseGuideDocument(blog);
    const fallbackMedia = buildInitialMediaState(blog);

    // Bug 3 fix: Merge client-provided media directly over Firestore system2_media
    const mergedHeroUrl = String(
      body.media?.hero_image_url ??
        blog.system2_media?.hero_image_url ??
        fallbackMedia.heroImageUrl ??
        ""
    ).trim();

    const mergedHeroMediaId =
      body.media?.hero_media_id !== undefined
        ? body.media.hero_media_id
        : blog.system2_media?.hero_media_id ?? fallbackMedia.heroMediaId ?? null;

    const mergedGalleryRange: GalleryRange =
      body.media?.gallery_range ??
      blog.system2_media?.gallery_range ??
      fallbackMedia.galleryRange;

    const rawGalleryImages = Array.isArray(body.media?.gallery_images)
      ? body.media.gallery_images
      : blog.system2_media?.gallery_images && blog.system2_media.gallery_images.length > 0
      ? blog.system2_media.gallery_images
      : fallbackMedia.galleryImages;

    const mergedGalleryImages: GalleryImageSlot[] = rawGalleryImages.map((slot) => ({
      url: String(slot.url ?? "").trim(),
      alt: String(slot.alt ?? "").trim(),
      ...(typeof slot.media_id === "number" ? { media_id: slot.media_id } : {}),
    }));

    if (!isValidHttpsUrl(mergedHeroUrl)) {
      return NextResponse.json(
        {
          error:
            "Hero Cover Image must have a valid https:// URL (upload via 'Upload to WP Media' or paste an https:// URL) before publishing to WordPress.",
        },
        { status: 400 }
      );
    }

    const invalidGalleryIdx = mergedGalleryImages.findIndex(
      (slot) => !isValidHttpsUrl(slot.url)
    );
    if (invalidGalleryIdx !== -1) {
      return NextResponse.json(
        {
          error: `Top Attractions Gallery Image Slot #${invalidGalleryIdx + 1} needs a valid https:// URL (upload via 'Upload to WP Media' or paste an https:// URL) before publishing.`,
        },
        { status: 400 }
      );
    }

    const categorySlug: PostCategorySlug = body.category_slug || parsed.category;
    const rawTags = Array.isArray(body.tags)
      ? body.tags
      : buildInitialTagsState(blog);
    const cleanTags = Array.from(
      new Map(
        rawTags
          .map((t) => String(t).replace(/\s+/g, " ").trim())
          .filter(Boolean)
          .map((t) => [t.toLowerCase(), t])
      ).values()
    );

    const catalogPosts = mergeCatalogWithBlogs(
      settings.more_guides_links.catalog_posts,
      allBlogs,
      settings.more_guides_links.view_all_guides_url
    );

    const compiledHtml = compileBlogHtml({
      parsed,
      heroImageUrl: mergedHeroUrl,
      galleryImages: mergedGalleryImages,
      settings,
      catalogPosts,
      forPreview: false,
    });

    // Persist merged media to Firestore right before compiling/publishing
    const mergedSystem2Media: System2Media = {
      ...(blog.system2_media ?? {
        hero_image_url: mergedHeroUrl,
        gallery_range: mergedGalleryRange,
        gallery_images: mergedGalleryImages,
      }),
      hero_image_url: mergedHeroUrl,
      hero_media_id: mergedHeroMediaId,
      gallery_range: mergedGalleryRange,
      gallery_images: mergedGalleryImages,
      formatted_html: compiledHtml,
      overrides: blog.system2_media?.overrides ?? parsed,
    };

    await updateBlogMedia(
      guideId,
      mergedSystem2Media,
      blog.system2_status || "formatted",
      cleanTags
    );

    // Bug 1 fix: Resolve categories & tags with IPv4-first + retries + warnings
    const warnings: string[] = [];
    const [resolvedCategoryId, resolvedTagIds] = await Promise.all([
      resolveOrCreateWordPressCategory(baseUrl, authHeader, categorySlug, warnings),
      resolveOrCreateWordPressTags(baseUrl, authHeader, cleanTags, warnings),
    ]);

    console.log("[WP Publish] Resolved category & tags:", {
      guideId,
      categorySlug,
      resolvedCategoryId,
      cleanTags,
      resolvedTagIds,
      warnings,
    });

    const rawFeaturedMedia =
      typeof body.featured_media_id === "number" && body.featured_media_id > 0
        ? body.featured_media_id
        : typeof mergedHeroMediaId === "number" && mergedHeroMediaId > 0
        ? mergedHeroMediaId
        : undefined;
    const featuredMediaId =
      rawFeaturedMedia !== undefined && Number.isInteger(Number(rawFeaturedMedia))
        ? Number(rawFeaturedMedia)
        : undefined;

    const seoTitle = blog.seo?.meta_title || parsed.title;
    const seoDesc = blog.seo?.meta_description || parsed.excerpt;

    const elementor = buildElementorFullWidthHtmlPayload(compiledHtml);

    const basePayload: Record<string, unknown> = {
      title: parsed.title || blog.article?.title || blog.destination?.canonical_name || "Travel Guide",
      slug: blog.seo?.slug || blog.article?.slug || undefined,
      status: publishStatus,
      content: compiledHtml,
      excerpt: parsed.excerpt || blog.seo?.meta_description || blog.article?.excerpt || "",
      template: "elementor_canvas",
      meta: {
        ...elementor.meta,
        _wp_page_template: "elementor_canvas",
        _elementor_css: "",
        rank_math_title: seoTitle,
        rank_math_description: seoDesc,
        _yoast_wpseo_title: seoTitle,
        _yoast_wpseo_metadesc: seoDesc,
      },
    };

    if (featuredMediaId) {
      basePayload.featured_media = featuredMediaId;
    }
    if (resolvedCategoryId) {
      basePayload.categories = [resolvedCategoryId];
    }
    if (resolvedTagIds.length > 0) {
      basePayload.tags = resolvedTagIds;
    }

    // Bug 2 fix: Verify existing WP post before deciding update vs create
    const candidatePostId =
      typeof body.wp_post_id === "number" && body.wp_post_id > 0
        ? body.wp_post_id
        : typeof blog.wordpress?.post_id === "number" && blog.wordpress.post_id > 0
        ? blog.wordpress.post_id
        : null;

    let targetEndpoint = `${baseUrl}/wp-json/wp/v2/posts`;
    let isUpdatingExisting = false;

    if (candidatePostId) {
      try {
        const verifyRes = await wpFetch(
          `${baseUrl}/wp-json/wp/v2/posts/${candidatePostId}?context=edit`,
          {
            method: "GET",
            headers: { Authorization: authHeader },
          }
        );
        if (verifyRes.ok) {
          const existingPost = (await verifyRes.json()) as { status?: string };
          if (existingPost.status !== "trash") {
            targetEndpoint = `${baseUrl}/wp-json/wp/v2/posts/${candidatePostId}`;
            isUpdatingExisting = true;
          }
        }
      } catch (err) {
        console.warn(
          `[WP Publish] Verification GET for post #${candidatePostId} failed, attempting update endpoint directly:`,
          err
        );
        targetEndpoint = `${baseUrl}/wp-json/wp/v2/posts/${candidatePostId}`;
        isUpdatingExisting = true;
      }
    }

    const sendPost = async (endpoint: string, payload: Record<string, unknown>) => {
      const res = await wpFetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      const text = await res.text();
      let json: Record<string, unknown> = {};
      try {
        json = JSON.parse(text) as Record<string, unknown>;
      } catch {
        // non-JSON
      }
      return { res, json };
    };

    let { res: wpRes, json: wpJson } = await sendPost(targetEndpoint, basePayload);

    // Only fall back to creating a new post if WordPress returns 404
    if (isUpdatingExisting && wpRes.status === 404) {
      targetEndpoint = `${baseUrl}/wp-json/wp/v2/posts`;
      isUpdatingExisting = false;
      ({ res: wpRes, json: wpJson } = await sendPost(targetEndpoint, basePayload));
    }

    // Graceful fallback if WordPress returns `rest_invalid_param` / `rest_invalid_type` on top-level `template`
    if (
      !wpRes.ok &&
      wpRes.status === 400 &&
      (wpJson.code === "rest_invalid_param" || wpJson.code === "rest_invalid_type")
    ) {
      const invalidParams =
        (wpJson.data as { params?: Record<string, unknown> } | undefined)?.params ?? {};
      const msg = typeof wpJson.message === "string" ? wpJson.message : "";
      if ("template" in invalidParams || /\btemplate\b/i.test(msg)) {
        const retryWithoutTemplate = { ...basePayload };
        delete retryWithoutTemplate.template;
        ({ res: wpRes, json: wpJson } = await sendPost(
          targetEndpoint,
          retryWithoutTemplate
        ));
      }
    }

    if (!wpRes.ok) {
      const wpMsg =
        typeof wpJson.message === "string"
          ? wpJson.message
          : `WordPress publish failed (${wpRes.status}).`;
      return NextResponse.json(
        {
          error: wpMsg,
          wp_status: wpRes.status,
          wp_code: wpJson.code,
          wp_data: wpJson.data,
          warnings,
        },
        { status: wpRes.status >= 400 && wpRes.status < 600 ? wpRes.status : 502 }
      );
    }

    let wpPostId = Number(wpJson.id);
    let wpPostUrl = String(wpJson.link ?? "");
    let wpPostStatus = String(wpJson.status ?? publishStatus);

    // Bug 1 safety check: if WP silently dropped categories or tags on POST, retry once with explicit IDs
    const returnedCats = Array.isArray(wpJson.categories)
      ? (wpJson.categories as number[])
      : [];
    const returnedTags = Array.isArray(wpJson.tags)
      ? (wpJson.tags as number[])
      : [];
    const missingCat =
      Boolean(resolvedCategoryId) && !returnedCats.includes(resolvedCategoryId!);
    const missingTag =
      resolvedTagIds.length > 0 &&
      resolvedTagIds.some((tid) => !returnedTags.includes(tid));

    if ((missingCat || missingTag) && Number.isFinite(wpPostId) && wpPostId > 0) {
      const termRetryPayload: Record<string, unknown> = {};
      if (resolvedCategoryId) termRetryPayload.categories = [resolvedCategoryId];
      if (resolvedTagIds.length > 0) termRetryPayload.tags = resolvedTagIds;
      const { res: retryTermRes, json: retryTermJson } = await sendPost(
        `${baseUrl}/wp-json/wp/v2/posts/${wpPostId}`,
        termRetryPayload
      );
      if (retryTermRes.ok) {
        wpJson = retryTermJson;
        wpPostUrl = String(retryTermJson.link ?? wpPostUrl);
        wpPostStatus = String(retryTermJson.status ?? wpPostStatus);
      } else {
        warnings.push("WordPress did not apply all category/tag assignments.");
      }
    }

    // Clear Elementor cache if updating an existing post so fresh HTML widget renders immediately
    if (isUpdatingExisting) {
      try {
        await wpFetch(`${baseUrl}/wp-json/elementor/v1/cache`, {
          method: "DELETE",
          headers: { Authorization: authHeader },
        }, 1);
      } catch {
        // best-effort cache clear
      }
    }

    const nextSystem2Status = publishStatus === "publish" ? "published" : "wp_draft";

    await Promise.all([
      updateBlogMedia(guideId, mergedSystem2Media, nextSystem2Status, cleanTags),
      updateBlogWordPress(
        guideId,
        {
          post_id: wpPostId,
          post_url: wpPostUrl,
          status: wpPostStatus,
          featured_media_id: featuredMediaId ?? null,
          category_id: resolvedCategoryId,
          tag_ids: resolvedTagIds,
          tags: cleanTags,
          synced_at: new Date().toISOString(),
        },
        nextSystem2Status,
        cleanTags
      ),
    ]);

    return NextResponse.json({
      success: true,
      updated_existing: isUpdatingExisting,
      wp_post_id: wpPostId,
      wp_post_url: wpPostUrl,
      wp_status: wpPostStatus,
      category_id: resolvedCategoryId,
      tag_ids: resolvedTagIds,
      tags: cleanTags,
      warnings,
    });
  } catch (error) {
    console.error("WordPress publish error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unexpected error publishing guide to WordPress.",
      },
      { status: 500 }
    );
  }
}
