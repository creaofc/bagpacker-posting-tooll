import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { StudioNavbar } from "@/components/StudioNavbar";
import { GuideStudioClient } from "@/components/GuideStudioClient";
import {
  getBlogById,
  getGlobalSettings,
  listGeneratedBlogs,
  mergeCatalogWithBlogs,
} from "@/lib/firestoreRepo";
import {
  buildInitialMediaState,
  buildInitialTagsState,
  parseGuideDocument,
} from "@/lib/guideParser";
import { getWordPressBaseUrlSafe } from "@/lib/wordpress";

export const dynamic = "force-dynamic";

export default async function GuideStudioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [blog, settings, allBlogs] = await Promise.all([
    getBlogById(id),
    getGlobalSettings(),
    listGeneratedBlogs(),
  ]);

  if (!blog) {
    return (
      <div className="min-h-screen bg-[#f8fafc]">
        <StudioNavbar />
        <main className="mx-auto max-w-2xl px-4 py-16 text-center">
          <h1 className="text-xl font-extrabold text-[#0f172a]">Guide not found</h1>
          <p className="mt-2 text-sm text-slate-600">
            No document with ID <code className="rounded bg-slate-100 px-1.5 py-0.5">{id}</code> exists in{" "}
            <code>bagpacker_generated_blogs</code>.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#f97316] px-4 py-2.5 text-xs font-bold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Guides Library
          </Link>
        </main>
      </div>
    );
  }

  const parsed = parseGuideDocument(blog);
  const media = buildInitialMediaState(blog);
  const initialTags = buildInitialTagsState(blog);
  const catalogPosts = mergeCatalogWithBlogs(
    settings.more_guides_links.catalog_posts,
    allBlogs,
    settings.more_guides_links.view_all_guides_url
  );
  const wpBaseUrl = getWordPressBaseUrlSafe();

  return (
    <GuideStudioClient
      blog={blog}
      initialParsed={parsed}
      initialHeroUrl={media.heroImageUrl}
      initialHeroMediaId={media.heroMediaId}
      initialGalleryRange={media.galleryRange}
      initialGalleryImages={media.galleryImages}
      initialTags={initialTags}
      settings={settings}
      catalogPosts={catalogPosts}
      wpBaseUrl={wpBaseUrl}
    />
  );
}
