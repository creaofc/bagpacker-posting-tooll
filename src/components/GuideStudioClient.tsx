"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Code2,
  Compass,
  ExternalLink,
  FileEdit,
  Globe,
  Image as ImageIcon,
  Loader2,
  Lock,
  MapPin,
  Monitor,
  Plus,
  Save,
  Send,
  SlidersHorizontal,
  Smartphone,
  Tablet,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { GetCodeModal } from "@/components/GetCodeModal";
import { CATEGORY_LABELS } from "@/lib/defaults";
import { getRangeBounds } from "@/lib/guideParser";
import { compileBlogHtml } from "@/lib/templateCompiler";
import {
  BlogDocument,
  CatalogPost,
  GalleryImageSlot,
  GalleryRange,
  GlobalTemplateSettings,
  ParsedGuideContent,
  PostCategorySlug,
  WordPressSyncInfo,
} from "@/types/blog";

interface GuideStudioClientProps {
  blog: BlogDocument;
  initialParsed: ParsedGuideContent;
  initialHeroUrl: string;
  initialHeroMediaId: number | null;
  initialGalleryRange: GalleryRange;
  initialGalleryImages: GalleryImageSlot[];
  initialTags: string[];
  settings: GlobalTemplateSettings;
  catalogPosts: CatalogPost[];
  wpBaseUrl: string;
}

type ViewportMode = "desktop" | "tablet" | "mobile";

interface AccordionProps {
  title: string;
  subtitle?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

function EditorAccordion({ title, subtitle, defaultOpen = false, children }: AccordionProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left transition hover:bg-[#f8fafc]"
      >
        <div>
          <div className="text-xs font-extrabold text-[#0f172a]">{title}</div>
          {subtitle && <div className="text-[11px] text-slate-500">{subtitle}</div>}
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
            open ? "rotate-180 text-[#f97316]" : ""
          }`}
        />
      </button>
      {open && <div className="border-t border-slate-100 p-4 space-y-3">{children}</div>}
    </div>
  );
}

export function GuideStudioClient({
  blog,
  initialParsed,
  initialHeroUrl,
  initialHeroMediaId,
  initialGalleryRange,
  initialGalleryImages,
  initialTags,
  settings,
  catalogPosts,
  wpBaseUrl,
}: GuideStudioClientProps) {
  const [parsed, setParsed] = useState<ParsedGuideContent>(initialParsed);
  const [heroImageUrl, setHeroImageUrl] = useState<string>(initialHeroUrl);
  const [heroMediaId, setHeroMediaId] = useState<number | null>(initialHeroMediaId);
  const [galleryRange, setGalleryRange] = useState<GalleryRange>(initialGalleryRange);
  const [galleryImages, setGalleryImages] = useState<GalleryImageSlot[]>(initialGalleryImages);
  const [tags, setTags] = useState<string[]>(initialTags);
  const [tagInput, setTagInput] = useState<string>("");
  const [viewport, setViewport] = useState<ViewportMode>("desktop");
  const [mobileTab, setMobileTab] = useState<"editor" | "preview">("editor");

  const [isSaving, setIsSaving] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isCodeModalOpen, setIsCodeModalOpen] = useState(false);

  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<string | null>(null);
  const [publishingStatus, setPublishingStatus] = useState<"draft" | "publish" | null>(null);
  const [wpSync, setWpSync] = useState<WordPressSyncInfo | null>(blog.wordpress ?? null);
  const [wpSuccessBanner, setWpSuccessBanner] = useState<{
    postId: number;
    postUrl: string;
    status: string;
  } | null>(null);

  const sysImages = useMemo(
    () => [...(blog.images ?? [])].sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
    [blog.images]
  );
  const featuredImageHint = sysImages.find((img) => img.is_featured) ?? sysImages[0];
  const galleryHints = useMemo(() => {
    const nonFeatured = sysImages.filter((img) => img !== featuredImageHint);
    return nonFeatured.length > 0 ? nonFeatured : sysImages;
  }, [sysImages, featuredImageHint]);

  const locality =
    blog.destination?.locality || blog.destination?.canonical_name || "Destination";
  const slug = blog.seo?.slug || blog.article?.slug || locality.toLowerCase();

  // Live preview HTML (includes preview document wrapper + placeholder SVG if gallery URLs are empty)
  const previewHtml = useMemo(
    () =>
      compileBlogHtml({
        parsed,
        heroImageUrl,
        galleryImages,
        settings,
        catalogPosts,
        forPreview: true,
      }),
    [parsed, heroImageUrl, galleryImages, settings, catalogPosts]
  );

  // Clean production HTML fragment for "Get the Code" and Firestore export
  const productionHtml = useMemo(
    () =>
      compileBlogHtml({
        parsed,
        heroImageUrl,
        galleryImages,
        settings,
        catalogPosts,
        forPreview: false,
      }),
    [parsed, heroImageUrl, galleryImages, settings, catalogPosts]
  );

  function handleRangeChange(nextRange: GalleryRange) {
    setGalleryRange(nextRange);
    const { min, max, defaultCount } = getRangeBounds(nextRange);
    setGalleryImages((prev) => {
      const targetCount =
        prev.length >= min && prev.length <= max ? prev.length : defaultCount;
      const next = prev.slice(0, targetCount);
      while (next.length < targetCount) {
        const idx = next.length;
        const hint = galleryHints[idx];
        next.push({
          url: "",
          alt: hint?.seo_alt_text || `${locality} scenic view ${idx + 1}`,
        });
      }
      return next;
    });
  }

  function handleAdjustSlotCount(delta: number) {
    const { min, max } = getRangeBounds(galleryRange);
    setGalleryImages((prev) => {
      const target = Math.max(min, Math.min(max, prev.length + delta));
      if (target === prev.length) return prev;
      if (target < prev.length) return prev.slice(0, target);
      const next = [...prev];
      while (next.length < target) {
        const idx = next.length;
        const hint = galleryHints[idx];
        next.push({
          url: "",
          alt: hint?.seo_alt_text || `${locality} scenic view ${idx + 1}`,
        });
      }
      return next;
    });
  }

  function handleGallerySlotChange(index: number, patch: Partial<GalleryImageSlot>) {
    setGalleryImages((prev) =>
      prev.map((slot, i) => (i === index ? { ...slot, ...patch } : slot))
    );
  }

  async function persistSystem2Media(params: {
    nextHeroUrl?: string;
    nextHeroMediaId?: number | null;
    nextGalleryImages?: GalleryImageSlot[];
    preserveWpStatus?: boolean;
  }) {
    const targetHeroUrl = params.nextHeroUrl ?? heroImageUrl;
    const targetHeroMediaId =
      params.nextHeroMediaId !== undefined ? params.nextHeroMediaId : heroMediaId;
    const targetGallery = params.nextGalleryImages ?? galleryImages;

    const compiled = compileBlogHtml({
      parsed,
      heroImageUrl: targetHeroUrl,
      galleryImages: targetGallery,
      settings,
      catalogPosts,
      forPreview: false,
    });

    const targetStatus =
      params.preserveWpStatus && wpSync?.status
        ? wpSync.status === "publish"
          ? "published"
          : "wp_draft"
        : "formatted";

    const res = await fetch(`/api/blogs/${blog.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system2_status: targetStatus,
        system2_tags: tags,
        system2_media: {
          hero_image_url: targetHeroUrl,
          hero_media_id: targetHeroMediaId,
          gallery_range: galleryRange,
          gallery_images: targetGallery,
          formatted_html: compiled,
          overrides: parsed,
        },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to save guide updates.");
    }
  }

  async function uploadToWordPressMedia(
    file: File | undefined,
    target: "hero" | number
  ) {
    if (!file) return;
    const targetKey = target === "hero" ? "hero" : `gallery-${target}`;
    setUploadingTarget(targetKey);
    setSaveError(null);
    setSaveToast(null);

    try {
      const altText =
        target === "hero"
          ? featuredImageHint?.seo_alt_text || `${locality} hero cover image`
          : galleryImages[target]?.alt || `${locality} scenic view ${target + 1}`;

      const titleSlug =
        target === "hero"
          ? `${slug}-hero-cover`
          : `${slug}-gallery-${target + 1}`;

      const form = new FormData();
      form.append("file", file);
      form.append("alt_text", altText);
      form.append("title", titleSlug);

      const res = await fetch("/api/wordpress/upload-media", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "WordPress Media upload failed.");
      }

      const uploadedUrl = String(data.source_url);
      const uploadedMediaId = Number(data.media_id);
      const returnedAlt = String(data.alt_text || altText);

      if (target === "hero") {
        setHeroImageUrl(uploadedUrl);
        setHeroMediaId(uploadedMediaId);
        await persistSystem2Media({
          nextHeroUrl: uploadedUrl,
          nextHeroMediaId: uploadedMediaId,
          preserveWpStatus: true,
        });
        setSaveToast("Hero cover uploaded to WordPress Media & saved to Firestore.");
      } else {
        const nextGallery = galleryImages.map((slot, i) =>
          i === target
            ? {
                ...slot,
                url: uploadedUrl,
                alt: returnedAlt,
                media_id: uploadedMediaId,
              }
            : slot
        );
        setGalleryImages(nextGallery);
        await persistSystem2Media({
          nextGalleryImages: nextGallery,
          preserveWpStatus: true,
        });
        setSaveToast(
          `Gallery Slot #${target + 1} uploaded to WordPress Media & saved to Firestore.`
        );
      }
      setTimeout(() => setSaveToast(null), 4000);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Failed to upload image to WordPress Media."
      );
    } finally {
      setUploadingTarget(null);
    }
  }

  async function handleSaveToFirestore() {
    setIsSaving(true);
    setSaveToast(null);
    setSaveError(null);
    try {
      await persistSystem2Media({ preserveWpStatus: true });
      setSaveToast("Saved media, edits & compiled HTML to Firestore.");
      setTimeout(() => setSaveToast(null), 3500);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to save guide.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handlePublishToWordPress(publishStatus: "draft" | "publish") {
    setPublishingStatus(publishStatus);
    setSaveError(null);
    setSaveToast(null);
    try {
      // Ensure latest URLs & edits are persisted to Firestore before publishing
      await persistSystem2Media({ preserveWpStatus: false });

      const res = await fetch("/api/wordpress/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guide_id: blog.id,
          wp_post_id: wpSync?.post_id ?? blog.wordpress?.post_id ?? undefined,
          publish_status: publishStatus,
          featured_media_id: heroMediaId ?? undefined,
          category_slug: parsed.category,
          tags,
          media: {
            hero_image_url: heroImageUrl,
            hero_media_id: heroMediaId,
            gallery_range: galleryRange,
            gallery_images: galleryImages,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to publish guide to WordPress.");
      }

      const nextSync: WordPressSyncInfo = {
        post_id: Number(data.wp_post_id),
        post_url: String(data.wp_post_url),
        status: String(data.wp_status),
        featured_media_id: heroMediaId ?? null,
        category_id: data.category_id ?? null,
        tag_ids: Array.isArray(data.tag_ids) ? data.tag_ids : undefined,
        tags: Array.isArray(data.tags) ? data.tags : tags,
        synced_at: new Date().toISOString(),
      };
      setWpSync(nextSync);
      setWpSuccessBanner({
        postId: nextSync.post_id,
        postUrl: nextSync.post_url,
        status: nextSync.status,
      });
      if (Array.isArray(data.warnings) && data.warnings.length > 0) {
        setSaveToast(`Synced with warnings: ${data.warnings.join(" | ")}`);
      }
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Failed to publish to WordPress."
      );
    } finally {
      setPublishingStatus(null);
    }
  }

  function addTagFromInput(raw: string) {
    const parts = raw
      .split(",")
      .map((s) => s.replace(/\s+/g, " ").trim())
      .filter(Boolean);
    if (parts.length === 0) return;

    setTags((prev) => {
      const existingLower = new Set(prev.map((t) => t.toLowerCase()));
      const additions: string[] = [];
      for (const p of parts) {
        if (!existingLower.has(p.toLowerCase())) {
          existingLower.add(p.toLowerCase());
          additions.push(p);
        }
      }
      return additions.length > 0 ? [...prev, ...additions] : prev;
    });
    setTagInput("");
  }

  function removeTag(idx: number) {
    setTags((prev) => prev.filter((_, i) => i !== idx));
  }

  const bounds = getRangeBounds(galleryRange);

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#f8fafc] lg:h-screen lg:overflow-hidden">
      {/* Studio Top Bar */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3 sm:gap-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-[#f8fafc] px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-orange-300 hover:text-[#f97316]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Library</span>
          </Link>

          <div className="hidden h-5 w-px bg-slate-200 sm:block" />

          <div className="flex min-w-0 items-center gap-2">
            <Compass className="hidden h-4 w-4 shrink-0 text-[#f97316] sm:block" />
            <div className="min-w-0 truncate">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate text-sm font-extrabold text-[#0f172a]">
                  {locality}
                </span>
                <span className="shrink-0 rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 text-[10px] font-bold uppercase text-[#ea580c]">
                  {CATEGORY_LABELS[parsed.category]}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Viewport Switcher */}
        <div className="flex items-center rounded-xl border border-slate-200 bg-[#f8fafc] p-1">
          {(
            [
              { id: "desktop", label: "Desktop", icon: Monitor },
              { id: "tablet", label: "768px", icon: Tablet },
              { id: "mobile", label: "390px", icon: Smartphone },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewport(id)}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                viewport === id
                  ? "bg-white text-[#f97316] shadow-sm"
                  : "text-slate-500 hover:text-[#0f172a]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{label}</span>
            </button>
          ))}
        </div>

        {/* Actions */}
        <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
          <Link
            href="/settings"
            className="hidden min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-orange-300 xl:inline-flex"
            title="Edit Global Brand Settings"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#f97316]" />
            <span>Global Settings</span>
          </Link>

          <button
            type="button"
            onClick={handleSaveToFirestore}
            disabled={isSaving || publishingStatus !== null}
            className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#0f172a] shadow-sm transition hover:border-orange-300 hover:bg-orange-50/40 disabled:opacity-60 sm:flex-none"
          >
            <Save className="h-3.5 w-3.5 shrink-0 text-[#f97316]" />
            <span>{isSaving ? "Saving..." : "Save Edits"}</span>
          </button>

          <button
            type="button"
            onClick={() => handlePublishToWordPress("draft")}
            disabled={publishingStatus !== null || uploadingTarget !== null}
            className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-orange-300 bg-orange-50 px-3 py-2 text-xs font-bold text-[#ea580c] shadow-sm transition hover:bg-orange-100 disabled:opacity-60 sm:flex-none"
          >
            {publishingStatus === "draft" ? (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
            ) : (
              <FileEdit className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{publishingStatus === "draft" ? "Saving Draft..." : "Save as WP Draft"}</span>
          </button>

          <button
            type="button"
            onClick={() => handlePublishToWordPress("publish")}
            disabled={publishingStatus !== null || uploadingTarget !== null}
            className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0f172a] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60 sm:flex-none"
          >
            {publishingStatus === "publish" ? (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5 shrink-0 text-[#f97316]" />
            )}
            <span>
              {publishingStatus === "publish"
                ? wpSync?.post_id
                  ? "Updating..."
                  : "Publishing..."
                : wpSync?.post_id
                ? "Update Published Post"
                : "Publish to WordPress"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsCodeModalOpen(true)}
            className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#f97316] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#ea580c] sm:flex-none"
          >
            <Code2 className="h-4 w-4 shrink-0" />
            <span>Get the Code</span>
          </button>
        </div>
      </header>

      {/* WordPress Sync / Status Toast Banners */}
      {(wpSuccessBanner || wpSync) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200 bg-emerald-50/90 px-4 py-2 text-xs text-emerald-900 sm:px-6">
          <div className="flex items-center gap-2 font-bold">
            <Globe className="h-4 w-4 text-emerald-600" />
            <span>
              {wpSuccessBanner
                ? wpSuccessBanner.status === "publish"
                  ? `Published live to WordPress (Post #${wpSuccessBanner.postId})`
                  : `Saved as WordPress Draft (Post #${wpSuccessBanner.postId})`
                : `Synced with WordPress (${wpSync?.status === "publish" ? "Published" : "Draft"} · Post #${wpSync?.post_id})`}
            </span>
          </div>
          <div className="flex items-center gap-3 font-bold">
            {(wpSuccessBanner?.postUrl || wpSync?.post_url) && (
              <a
                href={wpSuccessBanner?.postUrl || wpSync?.post_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-emerald-700 underline hover:text-emerald-900"
              >
                <span>View on WordPress</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {wpBaseUrl && (wpSuccessBanner?.postId || wpSync?.post_id) && (
              <a
                href={`${wpBaseUrl}/wp-admin/post.php?post=${
                  wpSuccessBanner?.postId || wpSync?.post_id
                }&action=edit`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] text-emerald-800 hover:bg-emerald-100"
              >
                <span>Open in WP Editor</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      )}

      {(saveToast || saveError) && (
        <div
          className={`flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold ${
            saveToast
              ? "bg-emerald-50 text-emerald-800 border-b border-emerald-200"
              : "bg-amber-50 text-amber-900 border-b border-amber-200"
          }`}
        >
          {saveToast ? (
            <>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>{saveToast}</span>
            </>
          ) : (
            <span>{saveError}</span>
          )}
        </div>
      )}

      {/* Mobile & Tablet Sticky Segmented Tab Switcher */}
      <div className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-4 py-2 backdrop-blur lg:hidden">
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-[#f8fafc] p-1">
          <button
            type="button"
            onClick={() => setMobileTab("editor")}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-extrabold transition ${
              mobileTab === "editor"
                ? "bg-white text-[#f97316] shadow-sm"
                : "text-slate-600 hover:text-[#0f172a]"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Editor</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("preview")}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-extrabold transition ${
              mobileTab === "preview"
                ? "bg-white text-[#f97316] shadow-sm"
                : "text-slate-600 hover:text-[#0f172a]"
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            <span>Live Preview</span>
          </button>
        </div>
      </div>

      {/* Split-Pane Studio Body */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* LEFT PANE: Structured Content & Media Editor */}
        <aside
          className={`${
            mobileTab === "editor" ? "block" : "hidden lg:block"
          } w-full shrink-0 space-y-4 overflow-y-auto border-b border-slate-200 bg-[#f8fafc] p-4 lg:w-[430px] lg:border-b-0 lg:border-r`}
        >
          {/* Category & Map Query */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#0f172a]">
                Guide Classification &amp; Map
              </span>
              <span className="text-[11px] font-semibold text-slate-400">
                ID: {parsed.postId}
              </span>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                Category (Auto-Analyzed, Editable)
              </label>
              <select
                value={parsed.category}
                onChange={(e) =>
                  setParsed((prev) => ({
                    ...prev,
                    category: e.target.value as PostCategorySlug,
                  }))
                }
                className="w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-3 py-2 text-xs font-semibold text-[#0f172a] focus:border-[#f97316] focus:bg-white focus:outline-none"
              >
                <option value="mountains">Mountains</option>
                <option value="beaches">Beaches</option>
                <option value="road-trips">Road Trips</option>
                <option value="hidden-places">Hidden Places</option>
              </select>
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-[11px] font-bold text-slate-600">
                <MapPin className="h-3.5 w-3.5 text-[#f97316]" />
                <span>Google Maps Location Query (<code>data-map-query</code>)</span>
              </label>
              <input
                type="text"
                value={parsed.mapQuery}
                onChange={(e) =>
                  setParsed((prev) => ({ ...prev, mapQuery: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-3 py-2 text-xs text-[#0f172a] focus:border-[#f97316] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <Tag className="h-3.5 w-3.5 text-[#f97316]" />
                  <span>WordPress Post Tags</span>
                </span>
                <span className="text-[10px] font-semibold text-slate-400">
                  {tags.length} tag{tags.length === 1 ? "" : "s"}
                </span>
              </label>

              {tags.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-2">
                  {tags.map((tag, idx) => (
                    <span
                      key={`${tag}-${idx}`}
                      className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-[#ea580c]"
                    >
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() => removeTag(idx)}
                        aria-label={`Remove tag ${tag}`}
                        className="rounded-full p-0.5 text-[#ea580c] hover:bg-orange-200/70"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-col gap-2 sm:flex-row sm:gap-1.5">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val.includes(",")) {
                      addTagFromInput(val);
                    } else {
                      setTagInput(val);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addTagFromInput(tagInput);
                    }
                  }}
                  placeholder="Type tag & press Enter or comma..."
                  className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-3 py-1.5 text-xs text-[#0f172a] focus:border-[#f97316] focus:bg-white focus:outline-none sm:flex-1"
                />
                <button
                  type="button"
                  onClick={() => addTagFromInput(tagInput)}
                  disabled={!tagInput.trim()}
                  className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-[#0f172a] hover:border-orange-300 hover:text-[#f97316] disabled:opacity-40 sm:w-auto"
                >
                  Add
                </button>
              </div>
            </div>
          </div>

          {/* Hero Cover Image */}
          <div
            className={`rounded-xl border p-4 space-y-3 transition ${
              dragOverTarget === "hero"
                ? "border-[#f97316] bg-orange-50/40"
                : "border-slate-200 bg-white"
            }`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverTarget("hero");
            }}
            onDragLeave={() => setDragOverTarget(null)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOverTarget(null);
              const file = e.dataTransfer.files?.[0];
              if (file) void uploadToWordPressMedia(file, "hero");
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-[#f97316]" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#0f172a]">
                  Hero Cover Image (Thumbnail)
                </span>
              </div>
              {heroMediaId && (
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                  WP Media #{heroMediaId}
                </span>
              )}
            </div>

            {featuredImageHint?.recommended_shot && (
              <div className="rounded-lg border border-orange-200 bg-orange-50/60 p-2.5 text-[11px] leading-relaxed text-slate-700">
                <span className="font-bold text-[#ea580c]">System 1 Recommended Shot: </span>
                {featuredImageHint.recommended_shot}
                {featuredImageHint.seo_alt_text && (
                  <div className="mt-1 text-slate-500">
                    <strong>SEO Alt:</strong> {featuredImageHint.seo_alt_text}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="url"
                value={heroImageUrl}
                onChange={(e) => {
                  setHeroImageUrl(e.target.value);
                  setHeroMediaId(null);
                }}
                placeholder="Paste Hero Thumbnail URL (https://...) or upload"
                className="min-h-[40px] min-w-0 w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-3 py-2 text-xs text-[#0f172a] focus:border-[#f97316] focus:bg-white focus:outline-none sm:flex-1"
              />

              <label
                className={`flex min-h-[40px] w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed px-3 py-2 text-xs font-bold transition sm:w-auto ${
                  uploadingTarget === "hero"
                    ? "border-orange-300 bg-orange-50 text-[#ea580c]"
                    : "border-orange-300 bg-orange-50/40 text-[#ea580c] hover:bg-orange-50"
                }`}
              >
                {uploadingTarget === "hero" ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Uploading...</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload to WP Media</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploadingTarget !== null}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    void uploadToWordPressMedia(f, "hero");
                  }}
                />
              </label>
            </div>

            {heroImageUrl && (
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={heroImageUrl}
                  alt="Hero preview"
                  className="h-28 w-full object-cover"
                />
              </div>
            )}
          </div>

          {/* Top Attractions Gallery Count Selector (STRICTLY 2-3, 3-5, 5-7) */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#0f172a]">
                Top Attractions Gallery
              </span>
              <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-[#ea580c] border border-orange-200">
                {galleryImages.length} active slots
              </span>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold text-slate-600">
                Gallery Image Count Range
              </label>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-[#f8fafc] p-1">
                {(["2-3", "3-5", "5-7"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => handleRangeChange(option)}
                    className={`rounded-lg py-1.5 text-xs font-extrabold transition ${
                      galleryRange === option
                        ? "bg-[#f97316] text-white shadow-sm"
                        : "text-slate-600 hover:bg-white hover:text-[#0f172a]"
                    }`}
                  >
                    {option} images
                  </button>
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                <span>
                  Exact slots ({bounds.min}–{bounds.max}):
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={galleryImages.length <= bounds.min}
                    onClick={() => handleAdjustSlotCount(-1)}
                    className="rounded border border-slate-200 bg-white px-2 py-0.5 font-bold text-slate-700 disabled:opacity-40"
                  >
                    −
                  </button>
                  <span className="font-bold text-[#0f172a]">{galleryImages.length}</span>
                  <button
                    type="button"
                    disabled={galleryImages.length >= bounds.max}
                    onClick={() => handleAdjustSlotCount(1)}
                    className="rounded border border-slate-200 bg-white px-2 py-0.5 font-bold text-slate-700 disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              {galleryImages.map((slot, idx) => {
                const hint = galleryHints[idx];
                const slotKey = `gallery-${idx}`;
                const isUploadingSlot = uploadingTarget === slotKey;
                const isDragOverSlot = dragOverTarget === slotKey;
                return (
                  <div
                    key={idx}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverTarget(slotKey);
                    }}
                    onDragLeave={() => setDragOverTarget(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOverTarget(null);
                      const file = e.dataTransfer.files?.[0];
                      if (file) void uploadToWordPressMedia(file, idx);
                    }}
                    className={`rounded-lg border p-2.5 space-y-1.5 transition ${
                      isDragOverSlot
                        ? "border-[#f97316] bg-orange-50/50"
                        : "border-slate-200 bg-[#f8fafc]"
                    }`}
                  >
                    <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold text-[#ea580c]">
                          Image Slot #{idx + 1}
                        </span>
                        {slot.media_id && (
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-700">
                            WP #{slot.media_id}
                          </span>
                        )}
                      </div>
                      <label className="inline-flex min-h-[36px] w-full cursor-pointer items-center justify-center gap-1 rounded-lg border border-orange-300 bg-white px-2.5 py-1 text-[11px] font-bold text-[#ea580c] hover:bg-orange-50 sm:w-auto">
                        {isUploadingSlot ? (
                          <>
                            <Loader2 className="h-3 w-3 animate-spin" />
                            <span>Uploading to WordPress...</span>
                          </>
                        ) : (
                          <>
                            <Upload className="h-3 w-3" />
                            <span>Upload to WP Media</span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          disabled={uploadingTarget !== null}
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = "";
                            void uploadToWordPressMedia(f, idx);
                          }}
                        />
                      </label>
                    </div>
                    {hint?.recommended_shot && (
                      <p className="text-[10.5px] leading-snug text-slate-500">
                        <strong>Suggested:</strong> {hint.recommended_shot}
                      </p>
                    )}
                    <input
                      type="url"
                      value={slot.url}
                      onChange={(e) =>
                        handleGallerySlotChange(idx, {
                          url: e.target.value,
                          media_id: null,
                        })
                      }
                      placeholder={`Image ${idx + 1} URL (https://...) or drag & drop`}
                      className="w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-[#0f172a] focus:border-[#f97316] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={slot.alt}
                      onChange={(e) =>
                        handleGallerySlotChange(idx, { alt: e.target.value })
                      }
                      placeholder="SEO Alt Text"
                      className="w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-700 focus:border-[#f97316] focus:outline-none"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Collapsible Section Editors */}
          <EditorAccordion title="Hero Title & Lead Excerpt" subtitle="Author (BagPacker) & Auto Date are strictly fixed">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">Title</label>
              <input
                type="text"
                value={parsed.title}
                onChange={(e) =>
                  setParsed((prev) => ({ ...prev, title: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-3 py-2 text-xs text-[#0f172a]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">Lead Excerpt</label>
              <textarea
                rows={3}
                value={parsed.excerpt}
                onChange={(e) =>
                  setParsed((prev) => ({ ...prev, excerpt: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-3 py-2 text-xs text-[#0f172a]"
              />
            </div>
          </EditorAccordion>

          <EditorAccordion title="Quick Trip Snapshot Strip" subtitle="4 top highlight cards">
            <div className="grid grid-cols-1 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600">
                  Best Time to Visit
                </label>
                <input
                  type="text"
                  value={parsed.snapshot.bestTime}
                  onChange={(e) =>
                    setParsed((prev) => ({
                      ...prev,
                      snapshot: { ...prev.snapshot, bestTime: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-3 py-1.5 text-xs text-[#0f172a]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600">
                  Nearest Transit Hub
                </label>
                <input
                  type="text"
                  value={parsed.snapshot.nearestHub}
                  onChange={(e) =>
                    setParsed((prev) => ({
                      ...prev,
                      snapshot: { ...prev.snapshot, nearestHub: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-3 py-1.5 text-xs text-[#0f172a]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600">
                  Ideal Duration
                </label>
                <input
                  type="text"
                  value={parsed.snapshot.idealDuration}
                  onChange={(e) =>
                    setParsed((prev) => ({
                      ...prev,
                      snapshot: { ...prev.snapshot, idealDuration: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-3 py-1.5 text-xs text-[#0f172a]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600">
                  Est. Daily Budget
                </label>
                <input
                  type="text"
                  value={parsed.snapshot.dailyBudget}
                  onChange={(e) =>
                    setParsed((prev) => ({
                      ...prev,
                      snapshot: { ...prev.snapshot, dailyBudget: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-3 py-1.5 text-xs text-[#0f172a]"
                />
              </div>
            </div>
          </EditorAccordion>

          <EditorAccordion title="1. Destination Overview" subtitle={`${parsed.overviewParagraphs.length} paragraphs`}>
            {parsed.overviewParagraphs.map((para, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500">
                    Paragraph {idx + 1}
                  </span>
                  {parsed.overviewParagraphs.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setParsed((prev) => ({
                          ...prev,
                          overviewParagraphs: prev.overviewParagraphs.filter(
                            (_, i) => i !== idx
                          ),
                        }))
                      }
                      className="text-[11px] text-slate-400 hover:text-slate-700"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <textarea
                  rows={3}
                  value={para}
                  onChange={(e) =>
                    setParsed((prev) => ({
                      ...prev,
                      overviewParagraphs: prev.overviewParagraphs.map((p, i) =>
                        i === idx ? e.target.value : p
                      ),
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-3 py-2 text-xs text-[#0f172a]"
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setParsed((prev) => ({
                  ...prev,
                  overviewParagraphs: [...prev.overviewParagraphs, ""],
                }))
              }
              className="inline-flex items-center gap-1 text-xs font-bold text-[#f97316]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Paragraph
            </button>
          </EditorAccordion>

          <EditorAccordion title="2. How to Reach" subtitle="By Air, By Train, By Road / Bus">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">Intro</label>
              <textarea
                rows={2}
                value={parsed.reachIntro}
                onChange={(e) =>
                  setParsed((prev) => ({ ...prev, reachIntro: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-3 py-2 text-xs text-[#0f172a]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">By Air</label>
              <textarea
                rows={2}
                value={parsed.reachCards.air}
                onChange={(e) =>
                  setParsed((prev) => ({
                    ...prev,
                    reachCards: { ...prev.reachCards, air: e.target.value },
                  }))
                }
                className="w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-3 py-2 text-xs text-[#0f172a]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">By Train</label>
              <textarea
                rows={2}
                value={parsed.reachCards.train}
                onChange={(e) =>
                  setParsed((prev) => ({
                    ...prev,
                    reachCards: { ...prev.reachCards, train: e.target.value },
                  }))
                }
                className="w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-3 py-2 text-xs text-[#0f172a]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                By Road / Bus
              </label>
              <textarea
                rows={2}
                value={parsed.reachCards.road}
                onChange={(e) =>
                  setParsed((prev) => ({
                    ...prev,
                    reachCards: { ...prev.reachCards, road: e.target.value },
                  }))
                }
                className="w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-3 py-2 text-xs text-[#0f172a]"
              />
            </div>
          </EditorAccordion>

          <EditorAccordion title="3. Scenic Views & Attractions List" subtitle={`${parsed.attractionsBullets.length} highlights`}>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">Intro</label>
              <textarea
                rows={2}
                value={parsed.viewsIntro}
                onChange={(e) =>
                  setParsed((prev) => ({ ...prev, viewsIntro: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-3 py-2 text-xs text-[#0f172a]"
              />
            </div>
            {parsed.attractionsBullets.map((item, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <textarea
                  rows={2}
                  value={item}
                  onChange={(e) =>
                    setParsed((prev) => ({
                      ...prev,
                      attractionsBullets: prev.attractionsBullets.map((b, i) =>
                        i === idx ? e.target.value : b
                      ),
                    }))
                  }
                  className="flex-1 rounded-lg border border-slate-200 bg-[#f8fafc] px-2.5 py-1.5 text-xs text-[#0f172a]"
                />
                <button
                  type="button"
                  onClick={() =>
                    setParsed((prev) => ({
                      ...prev,
                      attractionsBullets: prev.attractionsBullets.filter(
                        (_, i) => i !== idx
                      ),
                    }))
                  }
                  className="mt-1.5 text-slate-400 hover:text-slate-700"
                  aria-label="Remove attraction"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setParsed((prev) => ({
                  ...prev,
                  attractionsBullets: [...prev.attractionsBullets, ""],
                }))
              }
              className="inline-flex items-center gap-1 text-xs font-bold text-[#f97316]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Highlight
            </button>
          </EditorAccordion>

          <EditorAccordion title="4. Day-by-Day Itinerary" subtitle={`${parsed.itineraryDays.length} day blocks`}>
            {parsed.itineraryDays.map((day, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-slate-200 bg-[#f8fafc] p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={day.dayLabel}
                    onChange={(e) =>
                      setParsed((prev) => ({
                        ...prev,
                        itineraryDays: prev.itineraryDays.map((d, i) =>
                          i === idx ? { ...d, dayLabel: e.target.value } : d
                        ),
                      }))
                    }
                    className="w-28 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-[#ea580c]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setParsed((prev) => ({
                        ...prev,
                        itineraryDays: prev.itineraryDays.filter((_, i) => i !== idx),
                      }))
                    }
                    className="text-slate-400 hover:text-slate-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  value={day.title}
                  onChange={(e) =>
                    setParsed((prev) => ({
                      ...prev,
                      itineraryDays: prev.itineraryDays.map((d, i) =>
                        i === idx ? { ...d, title: e.target.value } : d
                      ),
                    }))
                  }
                  placeholder="Route / Day Title"
                  className="w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0f172a]"
                />
                <textarea
                  rows={2}
                  value={day.description}
                  onChange={(e) =>
                    setParsed((prev) => ({
                      ...prev,
                      itineraryDays: prev.itineraryDays.map((d, i) =>
                        i === idx ? { ...d, description: e.target.value } : d
                      ),
                    }))
                  }
                  className="w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setParsed((prev) => ({
                  ...prev,
                  itineraryDays: [
                    ...prev.itineraryDays,
                    {
                      dayLabel: `Day ${prev.itineraryDays.length + 1}`,
                      title: "New Exploration Stop",
                      description: "",
                    },
                  ],
                }))
              }
              className="inline-flex items-center gap-1 text-xs font-bold text-[#f97316]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Day
            </button>
          </EditorAccordion>

          <EditorAccordion title="6. Essential Travel Tips" subtitle="Highlight tip callout">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">Tip Title</label>
              <input
                type="text"
                value={parsed.tipTitle}
                onChange={(e) =>
                  setParsed((prev) => ({ ...prev, tipTitle: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-3 py-1.5 text-xs text-[#0f172a]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">Tip Summary</label>
              <textarea
                rows={3}
                value={parsed.tipBody}
                onChange={(e) =>
                  setParsed((prev) => ({ ...prev, tipBody: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-3 py-2 text-xs text-[#0f172a]"
              />
            </div>
          </EditorAccordion>

          <EditorAccordion title="7. Frequently Asked Questions" subtitle={`${parsed.faqs.length} Q&A pairs`}>
            {parsed.faqs.map((faq, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-slate-200 bg-[#f8fafc] p-3 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#ea580c]">
                    FAQ #{idx + 1} {idx === 0 ? "(Open by default)" : ""}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setParsed((prev) => ({
                        ...prev,
                        faqs: prev.faqs.filter((_, i) => i !== idx),
                      }))
                    }
                    className="text-slate-400 hover:text-slate-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  value={faq.question}
                  onChange={(e) =>
                    setParsed((prev) => ({
                      ...prev,
                      faqs: prev.faqs.map((f, i) =>
                        i === idx ? { ...f, question: e.target.value } : f
                      ),
                    }))
                  }
                  placeholder="Question"
                  className="w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0f172a]"
                />
                <textarea
                  rows={2}
                  value={faq.answer}
                  onChange={(e) =>
                    setParsed((prev) => ({
                      ...prev,
                      faqs: prev.faqs.map((f, i) =>
                        i === idx ? { ...f, answer: e.target.value } : f
                      ),
                    }))
                  }
                  placeholder="Answer"
                  className="w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setParsed((prev) => ({
                  ...prev,
                  faqs: [...prev.faqs, { question: "", answer: "" }],
                }))
              }
              className="inline-flex items-center gap-1 text-xs font-bold text-[#f97316]"
            >
              <Plus className="h-3.5 w-3.5" /> Add FAQ
            </button>
          </EditorAccordion>

          {/* Locked / Global Info Footer */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-[11px] text-slate-500 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-[#0f172a]">
              <Lock className="h-3.5 w-3.5 text-[#f97316]" />
              <span>Fixed &amp; Global Brand Blocks</span>
            </div>
            <p>
              Author (<strong>BagPacker</strong>), Auto-Date script, and the 7-item Sidebar TOC are strictly fixed. Trip Planner CTA, Authenticity Note, and Team Footer are managed in{" "}
              <Link href="/settings" className="font-bold text-[#f97316] underline">
                Global Brand Settings
              </Link>
              .
            </p>
          </div>
        </aside>

        {/* RIGHT PANE: Responsive Live Iframe Preview */}
        <section
          className={`${
            mobileTab === "preview" ? "flex" : "hidden lg:flex"
          } min-h-[65vh] flex-1 min-w-0 flex-col overflow-x-auto overflow-y-auto bg-slate-200/70 p-3 sm:p-5 lg:min-h-[calc(100vh-180px)]`}
        >
          <div
            className="mx-auto min-h-[65vh] flex-1 shrink-0 overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-xl transition-all duration-300 lg:min-h-[calc(100vh-180px)]"
            style={{
              width:
                viewport === "desktop"
                  ? "100%"
                  : viewport === "tablet"
                  ? "768px"
                  : "390px",
            }}
          >
            <iframe
              title={`Live Preview - ${locality}`}
              srcDoc={previewHtml}
              className="h-full min-h-[65vh] w-full border-0 bg-white lg:min-h-[calc(100vh-180px)]"
            />
          </div>
        </section>
      </div>

      {/* Get the Code Modal */}
      <GetCodeModal
        isOpen={isCodeModalOpen}
        onClose={() => setIsCodeModalOpen(false)}
        htmlCode={productionHtml}
        slug={slug}
        destinationName={locality}
      />
    </div>
  );
}
