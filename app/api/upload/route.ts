import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { requireUserId } from "@/lib/auth-helpers";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    await requireUserId();
    const form = await req.formData();
    const file = form.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ message: "file is required" }, { status: 400 });
    }

    const storageDir =
      process.env.FILE_STORAGE_DIR || path.join(process.cwd(), "public/uploads");
    await fs.mkdir(storageDir, { recursive: true });

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const ext = path.extname(file.name) || "";
    const id = randomUUID();
    const filename = `${id}${ext}`;
    const destPath = path.join(storageDir, filename);

    await fs.writeFile(destPath, buffer);

    const publicPath = storageDir.startsWith("public")
      ? destPath.replace(path.join(process.cwd(), "public"), "")
      : `/uploads/${filename}`;

    return NextResponse.json({
      url: publicPath,
      name: file.name,
      size: file.size,
      mimeType: file.type,
    });
  } catch (error) {
    if (error instanceof Response) return error;
    return NextResponse.json(
      { message: "Failed to upload file" },
      { status: 500 },
    );
  }
}
