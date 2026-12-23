"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  Plus,
  RotateCcw,
  Save,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { CATEGORY_LABELS, DEFAULT_GLOBAL_SETTINGS } from "@/lib/defaults";
import { CatalogPost, GlobalTemplateSettings, PostCategorySlug } from "@/types/blog";

interface GlobalSettingsFormProps {
  initialSettings: GlobalTemplateSettings;
}

export function GlobalSettingsForm({ initialSettings }: GlobalSettingsFormProps) {
  const [settings, setSettings] = useState<GlobalTemplateSettings>(initialSettings);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showCatalogEditor, setShowCatalogEditor] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    setSaveMessage(null);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save global settings.");
      }
      setSettings(data.settings);
      setSaveMessage(
        "Global Brand Settings saved to Firestore. Every existing and future guide will render with these updated blocks."
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setIsSaving(false);
    }
  }

  function handleResetDefaults() {
    setSettings(DEFAULT_GLOBAL_SETTINGS);
    setSaveMessage(null);
  }

  function updateCatalogItem(index: number, patch: Partial<CatalogPost>) {
    setSettings((prev) => {
      const next = [...prev.more_guides_links.catalog_posts];
      const updated = { ...next[index], ...patch };
      if (patch.category) {
        updated.categoryLabel = CATEGORY_LABELS[patch.category];
      }
      next[index] = updated;
      return {
        ...prev,
        more_guides_links: {
          ...prev.more_guides_links,
          catalog_posts: next,
        },
      };
    });
  }

  function addCatalogItem() {
    const newItem: CatalogPost = {
      id: `guide-custom-${Date.now()}`,
      title: "New Destination Travel Guide",
      excerpt: "Explore routes, viewpoints, and local tips for this destination.",
      category: "mountains",
      categoryLabel: "Mountains",
      url: settings.more_guides_links.view_all_guides_url,
      image:
        "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=900&q=80",
      readTime: "7 min read",
    };
    setSettings((prev) => ({
      ...prev,
      more_guides_links: {
        ...prev.more_guides_links,
        catalog_posts: [...prev.more_guides_links.catalog_posts, newItem],
      },
    }));
  }

  function removeCatalogItem(index: number) {
    setSettings((prev) => ({
      ...prev,
      more_guides_links: {
        ...prev.more_guides_links,
        catalog_posts: prev.more_guides_links.catalog_posts.filter((_, i) => i !== index),
      },
    }));
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#f97316]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Guides Library
          </Link>
          <h1 className="mt-1 text-xl font-extrabold tracking-tight text-[#0f172a] sm:text-2xl">
            Global Fixed &amp; Brand Settings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Stored in <code className="break-all rounded bg-slate-100 px-1.5 py-0.5 text-xs">bagpacker_template_settings/global</code>. Updating these blocks updates every previous, current, and future blog automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetDefaults}
          className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 hover:border-slate-300 hover:bg-slate-50 sm:w-auto"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to Defaults
        </button>
      </div>

      {saveMessage && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div>{saveMessage}</div>
        </div>
      )}

      {errorMessage && (
        <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Error:</strong> {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 1. Trip Planner CTA Banner */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <Sparkles className="h-5 w-5 shrink-0 text-[#f97316]" />
            <div>
              <h2 className="text-base font-extrabold text-[#0f172a]">
                Trip Planner CTA Banner
              </h2>
              <p className="text-xs text-slate-500">
                Dark conversion banner rendered below Essential Travel Tips (<code>.bp-post-planner-cta</code>).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-bold text-slate-700">Heading</label>
              <input
                type="text"
                required
                value={settings.planner_cta.heading}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    planner_cta: { ...prev.planner_cta, heading: e.target.value },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2.5 text-sm text-[#0f172a] focus:border-[#f97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-bold text-slate-700">Subtext</label>
              <input
                type="text"
                required
                value={settings.planner_cta.subtext}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    planner_cta: { ...prev.planner_cta, subtext: e.target.value },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2.5 text-sm text-[#0f172a] focus:border-[#f97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">Button Text</label>
              <input
                type="text"
                required
                value={settings.planner_cta.button_text}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    planner_cta: { ...prev.planner_cta, button_text: e.target.value },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2.5 text-sm text-[#0f172a] focus:border-[#f97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">Button URL</label>
              <input
                type="url"
                required
                value={settings.planner_cta.button_url}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    planner_cta: { ...prev.planner_cta, button_url: e.target.value },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2.5 text-sm text-[#0f172a] focus:border-[#f97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>
          </div>
        </section>

        {/* 2. Authenticity Note */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <ShieldCheck className="h-5 w-5 text-[#f97316]" />
            <div>
              <h2 className="text-base font-extrabold text-[#0f172a]">
                Authenticity Note
              </h2>
              <p className="text-xs text-slate-500">
                First-hand exploration note block (<code>.bp-exp-note</code>).
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">Heading</label>
              <input
                type="text"
                required
                value={settings.authenticity_note.heading}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    authenticity_note: {
                      ...prev.authenticity_note,
                      heading: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2.5 text-sm text-[#0f172a] focus:border-[#f97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">Body</label>
              <textarea
                rows={3}
                required
                value={settings.authenticity_note.body}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    authenticity_note: {
                      ...prev.authenticity_note,
                      body: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2.5 text-sm leading-relaxed text-[#0f172a] focus:border-[#f97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>
          </div>
        </section>

        {/* 3. Footer Credit */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <Compass className="h-5 w-5 shrink-0 text-[#f97316]" />
            <div>
              <h2 className="text-base font-extrabold text-[#0f172a]">
                Team Footer Credit
              </h2>
              <p className="text-xs text-slate-500">
                Appears in <code>.bp-post-footer</code> on every guide. (Note: Hero author pill remains strictly fixed as <strong>BagPacker</strong>.)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">Team Name</label>
              <input
                type="text"
                required
                value={settings.footer_brand.team_name}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    footer_brand: { ...prev.footer_brand, team_name: e.target.value },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2.5 text-sm text-[#0f172a] focus:border-[#f97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Powered By Prefix
              </label>
              <input
                type="text"
                value={settings.footer_brand.powered_by_prefix}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    footer_brand: {
                      ...prev.footer_brand,
                      powered_by_prefix: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2.5 text-sm text-[#0f172a] focus:border-[#f97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Powered By Name
              </label>
              <input
                type="text"
                required
                value={settings.footer_brand.powered_by_name}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    footer_brand: {
                      ...prev.footer_brand,
                      powered_by_name: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2.5 text-sm text-[#0f172a] focus:border-[#f97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Powered By URL
              </label>
              <input
                type="url"
                required
                value={settings.footer_brand.powered_by_url}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    footer_brand: {
                      ...prev.footer_brand,
                      powered_by_url: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2.5 text-sm text-[#0f172a] focus:border-[#f97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>
          </div>
        </section>

        {/* 4. Share & Social + Discovery Links */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <Share2 className="h-5 w-5 shrink-0 text-[#f97316]" />
            <div>
              <h2 className="text-base font-extrabold text-[#0f172a]">
                Share, Social &amp; More Guides Links
              </h2>
              <p className="text-xs text-slate-500">
                Controls sidebar share card, footer social icons, and bottom discovery links.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Sidebar Share Heading
              </label>
              <input
                type="text"
                required
                value={settings.share_and_social.sidebar_heading}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    share_and_social: {
                      ...prev.share_and_social,
                      sidebar_heading: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2.5 text-sm text-[#0f172a] focus:border-[#f97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Instagram URL
              </label>
              <input
                type="url"
                required
                value={settings.share_and_social.instagram_url}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    share_and_social: {
                      ...prev.share_and_social,
                      instagram_url: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2.5 text-sm text-[#0f172a] focus:border-[#f97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                YouTube URL
              </label>
              <input
                type="url"
                required
                value={settings.share_and_social.youtube_url}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    share_and_social: {
                      ...prev.share_and_social,
                      youtube_url: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2.5 text-sm text-[#0f172a] focus:border-[#f97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                View All Guides URL
              </label>
              <input
                type="url"
                required
                value={settings.more_guides_links.view_all_guides_url}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    more_guides_links: {
                      ...prev.more_guides_links,
                      view_all_guides_url: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2.5 text-sm text-[#0f172a] focus:border-[#f97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Explore Category URL
              </label>
              <input
                type="url"
                required
                value={settings.more_guides_links.explore_category_url}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    more_guides_links: {
                      ...prev.more_guides_links,
                      explore_category_url: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2.5 text-sm text-[#0f172a] focus:border-[#f97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                WhatsApp Share Base URL
              </label>
              <input
                type="url"
                required
                value={settings.share_and_social.whatsapp_share_base}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    share_and_social: {
                      ...prev.share_and_social,
                      whatsapp_share_base: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2.5 text-sm text-[#0f172a] focus:border-[#f97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>
          </div>

          {/* Collapsible Catalog Posts Editor */}
          <div className="mt-6 border-t border-slate-100 pt-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold text-[#0f172a]">
                  Bottom Discovery Catalog (<code>ALL_BLOG_POSTS</code> —{" "}
                  {settings.more_guides_links.catalog_posts.length} items)
                </p>
                <p className="text-xs text-slate-500">
                  Automatically enriched with other formatted Firebase guides when compiled.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCatalogEditor((v) => !v)}
                className="inline-flex min-h-[40px] w-full items-center justify-center rounded-lg border border-slate-200 bg-[#f8fafc] px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 sm:w-auto"
              >
                {showCatalogEditor ? "Hide Catalog" : "Edit Default Catalog"}
              </button>
            </div>

            {showCatalogEditor && (
              <div className="mt-4 space-y-3">
                {settings.more_guides_links.catalog_posts.map((post, idx) => (
                  <div
                    key={post.id || idx}
                    className="rounded-xl border border-slate-200 bg-[#f8fafc] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#ea580c]">
                        Catalog Item #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeCatalogItem(idx)}
                        className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                      <input
                        type="text"
                        value={post.title}
                        onChange={(e) => updateCatalogItem(idx, { title: e.target.value })}
                        placeholder="Guide title"
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0f172a]"
                      />
                      <select
                        value={post.category}
                        onChange={(e) =>
                          updateCatalogItem(idx, {
                            category: e.target.value as PostCategorySlug,
                          })
                        }
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0f172a]"
                      >
                        <option value="mountains">Mountains</option>
                        <option value="beaches">Beaches</option>
                        <option value="road-trips">Road Trips</option>
                        <option value="hidden-places">Hidden Places</option>
                      </select>
                      <input
                        type="url"
                        value={post.url}
                        onChange={(e) => updateCatalogItem(idx, { url: e.target.value })}
                        placeholder="Post URL"
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0f172a]"
                      />
                      <input
                        type="url"
                        value={post.image}
                        onChange={(e) => updateCatalogItem(idx, { image: e.target.value })}
                        placeholder="Thumbnail Image URL"
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0f172a]"
                      />
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addCatalogItem}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-orange-300 bg-orange-50/60 px-3 py-2 text-xs font-bold text-[#ea580c] hover:bg-orange-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Catalog Post
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Save Bar */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#f97316] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#ea580c] disabled:opacity-60 sm:w-auto"
          >
            <Save className="h-4 w-4" />
            <span>{isSaving ? "Saving Global Settings..." : "Save Global Settings"}</span>
          </button>
        </div>
      </form>
    </main>
  );
}
