import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

async function ensureCraftsBucket() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceKey) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  try {
    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: existing } = await admin.storage.getBucket("crafts");
    if (!existing) {
      const { error } = await admin.storage.createBucket("crafts", {
        public: true,
      });
      if (error) {
        return NextResponse.json(
          { ok: false, error: error.message },
          { status: 500 }
        );
      }
      return NextResponse.json({ ok: true, created: true });
    }

    return NextResponse.json({ ok: true, created: false });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Bucket initialization failed" },
      { status: 500 }
    );
  }
}

export async function POST() {
  return ensureCraftsBucket();
}

export async function GET() {
  return ensureCraftsBucket();
}
