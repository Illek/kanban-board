// src/app/api/permissions/route.ts
import { NextResponse } from "next/server";

const ALL_PERMISSIONS = [
  "task.create",
  "task.view.own",
  "task.view.team",
  "task.edit.own",
  "task.edit.progress",
  "task.assign.designer",
  "task.reassign",
  "task.take",
  "task.set.deadline",
  "task.chat",
  "task.upload.result",
  "task.download.result",
  "gallery.view.own",
  "gallery.view.team",
  "gallery.full",
  "user.manage",
  "role.manage",
  "settings.manage",
  // добавь по необходимости ещё ключи
];

export async function GET() {
  return NextResponse.json({ success: true, data: ALL_PERMISSIONS });
}
