import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/auth-helpers";
import { RoomType, RoomRole } from "@prisma/client";

export async function GET() {
  try {
    const userId = await requireUserId();
    const rooms = await prisma.room.findMany({
      where: { members: { some: { userId } } },
      include: {
        members: { select: { userId: true, role: true } },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            id: true,
            content: true,
            createdAt: true,
            senderId: true,
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });
    return NextResponse.json({ rooms });
  } catch (error) {
    if (error instanceof Response) return error;
    return NextResponse.json(
      { message: "Failed to load rooms" },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  try {
    const userId = await requireUserId();
    const body = await req.json();
    const { name, type, memberIds = [] } = body as {
      name?: string;
      type?: RoomType;
      memberIds?: string[];
    };

    const normalizedType = type ?? RoomType.GROUP;
    const uniqueMembers = Array.from(new Set([userId, ...memberIds]));

    const room = await prisma.room.create({
      data: {
        name: name ?? (normalizedType === RoomType.DM ? null : "New room"),
        type: normalizedType,
        createdBy: userId,
        members: {
          create: uniqueMembers.map((id) => ({
            userId: id,
            role: id === userId ? RoomRole.ADMIN : RoomRole.MEMBER,
          })),
        },
      },
      include: {
        members: true,
      },
    });

    return NextResponse.json({ room }, { status: 201 });
  } catch (error) {
    if (error instanceof Response) return error;
    return NextResponse.json(
      { message: "Failed to create room" },
      { status: 500 },
    );
  }
}
