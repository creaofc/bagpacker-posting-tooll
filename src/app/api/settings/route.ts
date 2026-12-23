import { NextRequest, NextResponse } from "next/server";
import { getGlobalSettings, saveGlobalSettings } from "@/lib/firestoreRepo";
import { GlobalTemplateSettings } from "@/types/blog";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const settings = await getGlobalSettings();
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("Failed to load global settings:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load global template settings.",
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = (await request.json()) as { settings?: GlobalTemplateSettings };
    if (!body?.settings) {
      return NextResponse.json(
        { error: "settings payload is required" },
        { status: 400 }
      );
    }

    const saved = await saveGlobalSettings(body.settings);
    return NextResponse.json({ ok: true, settings: saved });
  } catch (error) {
    console.error("Failed to save global settings:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to update global template settings.",
      },
      { status: 500 }
    );
  }
}
