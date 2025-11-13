// src/app/api/materials/[id]/route.ts
import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;
    if (!id)
      return NextResponse.json(
        { success: false, error: "Missing id" },
        { status: 400 }
      );

    const material = await prisma.material.findUnique({ where: { id } });
    if (!material)
      return NextResponse.json(
        { success: false, error: "Material not found" },
        { status: 404 }
      );

    // delete links in task_materials
    await prisma.taskMaterial.deleteMany({ where: { materialId: id } });

    // delete physical file (if any)
    try {
      if (
        material.type === "FILE" &&
        material.content?.startsWith("/uploads/")
      ) {
        const rel = material.content.replace(/^\//, ""); // uploads/xxx
        const absolute = path.join(process.cwd(), "public", rel);
        if (fs.existsSync(absolute)) {
          fs.unlinkSync(absolute);
        }
      }
    } catch (e) {
      console.warn("Failed to remove file from disk:", e);
      // do not fail entire delete because of disk issue
    }

    // delete material record
    await prisma.material.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Delete material error:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Delete failed" },
      { status: 500 }
    );
  }
}
