import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/auth-helpers";
import { MessageType } from "@prisma/client";

const PAGE_SIZE = 30;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const roomId = searchParams.get("roomId");
  const cursor = searchParams.get("cursor");

  if (!roomId) {
    return NextResponse.json({ message: "roomId required" }, { status: 400 });
  }

  try {
    await requireUserId();
    const messages = await prisma.message.findMany({
      where: { roomId },
      take: PAGE_SIZE + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      orderBy: { createdAt: "desc" },
      include: {
        sender: { select: { id: true, name: true, image: true } },
        attachments: true,
      },
    });

    const hasMore = messages.length > PAGE_SIZE;
    const items = hasMore ? messages.slice(0, -1) : messages;
    const nextCursor = hasMore ? items[items.length - 1]?.id : null;

    return NextResponse.json({
      messages: items.reverse(),
      nextCursor,
    });
  } catch (error) {
    if (error instanceof Response) return error;
    return NextResponse.json(
      { message: "Failed to load messages" },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  try {
    const userId = await requireUserId();
    const body = await req.json();
    const { roomId, content, attachments = [], messageType } = body as {
      roomId?: string;
      content?: string;
      attachments?: Array<{
        url: string;
        name: string;
        mimeType: string;
        size?: number;
      }>;
      messageType?: MessageType;
    };

    if (!roomId) {
      return NextResponse.json(
        { message: "roomId required" },
        { status: 400 },
      );
    }

    if (!content && (!attachments || attachments.length === 0)) {
      return NextResponse.json(
        { message: "content or attachments required" },
        { status: 400 },
      );
    }

    const created = await prisma.message.create({
      data: {
        roomId,
        senderId: userId,
        content,
        messageType: messageType ?? (attachments.length ? "FILE" : "TEXT"),
        attachments: attachments.length
          ? {
              create: attachments.map((a) => ({
                url: a.url,
                name: a.name,
                mimeType: a.mimeType,
                size: a.size,
              })),
            }
          : undefined,
      },
      include: {
        sender: { select: { id: true, name: true, image: true } },
        attachments: true,
      },
    });

    return NextResponse.json({ message: created }, { status: 201 });
  } catch (error) {
    if (error instanceof Response) return error;
    return NextResponse.json(
      { message: "Failed to send message" },
      { status: 500 },
    );
  }
}
