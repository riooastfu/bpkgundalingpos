import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const MAX_BYTES = 2 * 1024 * 1024; // 2MB

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File gambar tidak ditemukan." },
        { status: 400 }
      );
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "File harus berupa gambar (PNG/JPG/WebP)." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Ukuran gambar maksimal 2 MB." },
        { status: 400 }
      );
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const fileName = `menu-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}.${ext}`;

    // 1. Coba upload ke Supabase Storage jika dikonfigurasi
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      const { error } = await supabase.storage
        .from("menu-images")
        .upload(fileName, bytes, {
          contentType: file.type,
          upsert: true,
        });

      if (!error) {
        const { data: publicData } = supabase.storage
          .from("menu-images")
          .getPublicUrl(fileName);
        return NextResponse.json({ url: publicData.publicUrl });
      }
    }

    // 2. Fallback lokal ke public/uploads/menu
    try {
      const uploadDir = path.join(process.cwd(), "public", "uploads", "menu");
      await mkdir(uploadDir, { recursive: true });
      await writeFile(path.join(uploadDir, fileName), bytes);
      return NextResponse.json({ url: `/uploads/menu/${fileName}` });
    } catch {
      // 3. Fallback serverless read-only filesystem: Data URL
      const base64 = Buffer.from(bytes).toString("base64");
      return NextResponse.json({
        url: `data:${file.type};base64,${base64}`,
      });
    }
  } catch (error) {
    console.error("POST /api/admin/upload error:", error);
    return NextResponse.json(
      { error: "Gagal mengunggah gambar menu." },
      { status: 500 }
    );
  }
}
