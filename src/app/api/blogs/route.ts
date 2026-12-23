import { NextResponse } from "next/server";
import { inferCategoryQuick, listGeneratedBlogs } from "@/lib/firestoreRepo";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const blogs = await listGeneratedBlogs();
    const enriched = blogs.map((b) => ({
      ...b,
      inferred_category: inferCategoryQuick(b),
    }));
    return NextResponse.json({ blogs: enriched });
  } catch (error) {
    console.error("Failed to list blogs from Firestore:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load guides from Firestore.",
      },
      { status: 500 }
    );
  }
}
