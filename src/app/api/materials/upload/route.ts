// src/app/api/materials/upload/route.ts
import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { prisma } from "@/lib/prisma";
import { MaterialType } from "@prisma/client";

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file") as File | null;
    const taskId = form.get("taskId")?.toString() || undefined;
    const formUserId = form.get("userId")?.toString() || undefined;
    const headerUserId = req.headers.get("x-user-id") || undefined;
    const userId = formUserId || headerUserId;

    if (!file)
      return NextResponse.json(
        { success: false, error: "No file provided" },
        { status: 400 }
      );
    if (!userId)
      return NextResponse.json(
        { success: false, error: "Missing user id" },
        { status: 400 }
      );

    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadsDir))
      fs.mkdirSync(uploadsDir, { recursive: true });

    const fileName = `${Date.now()}-${(file as any).name ?? "upload"}`;
    const filePath = path.join(uploadsDir, fileName);
    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(filePath, buffer);

    const publicPath = `/uploads/${fileName}`;

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user)
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );

    // create material record
    const material = await prisma.material.create({
      data: {
        name: (file as any).name || fileName,
        description: null,
        type: MaterialType.FILE,
        content: publicPath,
        tags: "[]",
        isTemplate: false,
        createdBy: userId,
      },
    });

    // create TaskMaterial link if taskId present
    if (taskId) {
      await prisma.taskMaterial.create({
        data: {
          taskId,
          materialId: material.id,
        },
      });
    }

    return NextResponse.json({ success: true, material }, { status: 201 });
  } catch (err: any) {
    console.error("Upload API error:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Upload failed" },
      { status: 500 }
    );
  }
}
