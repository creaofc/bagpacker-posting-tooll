import { StudioNavbar } from "@/components/StudioNavbar";
import { GuidesLibraryClient, LibraryBlogItem } from "@/components/GuidesLibraryClient";
import { inferCategoryQuick, listGeneratedBlogs } from "@/lib/firestoreRepo";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let blogs: LibraryBlogItem[] = [];
  let loadError: string | null = null;

  try {
    const raw = await listGeneratedBlogs();
    blogs = raw.map((b) => ({
      ...b,
      inferred_category: inferCategoryQuick(b),
    }));
  } catch (err) {
    loadError =
      err instanceof Error ? err.message : "Unable to connect to Firestore.";
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f8fafc]">
      <StudioNavbar />
      <GuidesLibraryClient initialBlogs={blogs} initialError={loadError} />
    </div>
  );
}
