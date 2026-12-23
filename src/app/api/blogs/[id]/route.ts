import { NextRequest, NextResponse } from "next/server";
import {
  getBlogById,
  getGlobalSettings,
  listGeneratedBlogs,
  mergeCatalogWithBlogs,
  updateBlogMedia,
} from "@/lib/firestoreRepo";
import { System2Media } from "@/types/blog";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const [blog, settings, allBlogs] = await Promise.all([
      getBlogById(id),
      getGlobalSettings(),
      listGeneratedBlogs(),
    ]);

    if (!blog) {
      return NextResponse.json({ error: "Guide not found" }, { status: 404 });
    }

    const catalogPosts = mergeCatalogWithBlogs(
      settings.more_guides_links.catalog_posts,
      allBlogs,
      settings.more_guides_links.view_all_guides_url
    );

    return NextResponse.json({ blog, settings, catalogPosts });
  } catch (error) {
    console.error("Failed to fetch guide details:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load guide from Firestore.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      system2_media?: System2Media;
      system2_status?: string;
      system2_tags?: string[];
    };

    if (!body?.system2_media) {
      return NextResponse.json(
        { error: "system2_media payload is required" },
        { status: 400 }
      );
    }

    const cleanTags = Array.isArray(body.system2_tags)
      ? body.system2_tags.map((t) => String(t).trim()).filter(Boolean)
      : undefined;

    await updateBlogMedia(
      id,
      body.system2_media,
      body.system2_status || "formatted",
      cleanTags
    );

    const updated = await getBlogById(id);
    return NextResponse.json({ ok: true, blog: updated });
  } catch (error) {
    console.error("Failed to save guide media/edits:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to save guide updates.",
      },
      { status: 500 }
    );
  }
}
