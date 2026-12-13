import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const rootDir = process.cwd();
    const targetDir = path.join(rootDir, "public", "frames-webp");

    // Read all WebP frame files from public/frames-webp
    let frameFiles: string[] = [];
    if (fs.existsSync(targetDir)) {
      frameFiles = fs
        .readdirSync(targetDir)
        .filter((f) => /\.(jpe?g|png|webp)$/i.test(f));
    }

    // Sort numerically (e.g. frame_0001.webp, frame_0002.webp...)
    frameFiles.sort((a, b) => {
      const numA = parseInt(a.replace(/\D/g, ""), 10) || 0;
      const numB = parseInt(b.replace(/\D/g, ""), 10) || 0;
      return numA - numB;
    });

    const framePaths = frameFiles.map((f) => `/frames-webp/${f}`);

    return NextResponse.json({ frames: framePaths });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
