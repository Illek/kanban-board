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
    const material = await prisma.material.findUnique({ where: { id } });
    if (!material)
      return NextResponse.json(
        { success: false, error: "Material not found" },
        { status: 404 }
      );

    // delete task-material links
    await prisma.taskMaterial.deleteMany({ where: { materialId: id } });

    // delete physical file if FILE
    if (material.type === "FILE" && material.content?.startsWith("/uploads/")) {
      const fp = path.join(
        process.cwd(),
        "public",
        material.content.replace(/^\//, "")
      );
      if (fs.existsSync(fp)) {
        try {
          fs.unlinkSync(fp);
        } catch (e) {
          console.warn("unlink failed", e);
        }
      }
    }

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
