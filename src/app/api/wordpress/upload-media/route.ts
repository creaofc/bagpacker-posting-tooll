import dns from "node:dns";
import { NextRequest, NextResponse } from "next/server";
import { getWordPressConfig, sanitizeFilename, wpFetch } from "@/lib/wordpress";

dns.setDefaultResultOrder("ipv4first");

export const dynamic = "force-dynamic";

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);

export async function POST(request: NextRequest) {
  try {
    const { baseUrl, authHeader } = getWordPressConfig();

    const formData = await request.formData();
    const fileEntry = formData.get("file");
    const altText = String(formData.get("alt_text") ?? "").trim();
    const title = String(formData.get("title") ?? "").trim();

    if (!(fileEntry instanceof File) || fileEntry.size === 0) {
      return NextResponse.json(
        { error: "A valid non-empty image file is required." },
        { status: 400 }
      );
    }

    const mimeType = fileEntry.type === "image/jpg" ? "image/jpeg" : fileEntry.type;
    if (!ALLOWED_MIME_TYPES.has(fileEntry.type)) {
      return NextResponse.json(
        {
          error: `Unsupported file type "${fileEntry.type || "unknown"}". Allowed types: image/jpeg, image/png, image/webp.`,
        },
        { status: 400 }
      );
    }

    const sanitizedFilename = sanitizeFilename(title || fileEntry.name || "image", mimeType);
    const arrayBuffer = await fileEntry.arrayBuffer();
    const binaryBuffer = Buffer.from(arrayBuffer);

    const uploadRes = await wpFetch(`${baseUrl}/wp-json/wp/v2/media`, {
      method: "POST",
      headers: {
        Authorization: authHeader,
        "Content-Disposition": `attachment; filename="${sanitizedFilename}"`,
        "Content-Type": mimeType,
      },
      body: binaryBuffer,
    });

    const uploadBodyText = await uploadRes.text();
    let mediaData: Record<string, unknown> = {};
    try {
      mediaData = JSON.parse(uploadBodyText) as Record<string, unknown>;
    } catch {
      // non-JSON response from WordPress/proxy
    }

    if (!uploadRes.ok) {
      const wpMsg =
        typeof mediaData.message === "string"
          ? mediaData.message
          : `WordPress Media upload failed (${uploadRes.status}).`;
      return NextResponse.json(
        {
          error: wpMsg,
          wp_status: uploadRes.status,
          wp_code: mediaData.code,
        },
        { status: uploadRes.status >= 400 && uploadRes.status < 600 ? uploadRes.status : 502 }
      );
    }

    const mediaId = Number(mediaData.id);
    const sourceUrl = String(mediaData.source_url ?? "");
    let finalAltText = String(mediaData.alt_text ?? "");

    if (altText && Number.isFinite(mediaId) && mediaId > 0) {
      try {
        const altRes = await wpFetch(`${baseUrl}/wp-json/wp/v2/media/${mediaId}`, {
          method: "POST",
          headers: {
            Authorization: authHeader,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ alt_text: altText }),
        });
        if (altRes.ok) {
          const altJson = (await altRes.json()) as Record<string, unknown>;
          finalAltText = String(altJson.alt_text ?? altText);
        } else {
          finalAltText = altText;
        }
      } catch {
        finalAltText = altText;
      }
    }

    return NextResponse.json({
      success: true,
      media_id: mediaId,
      source_url: sourceUrl,
      alt_text: finalAltText || altText,
    });
  } catch (error) {
    console.error("WordPress upload-media error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unexpected error uploading media to WordPress.",
      },
      { status: 500 }
    );
  }
}
