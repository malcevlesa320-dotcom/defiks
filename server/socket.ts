import type { Server as HTTPServer } from "http";
import { Server as IOServer, Socket } from "socket.io";

type ServerWithIO = HTTPServer & {
  io?: IOServer;
};

type JoinPayload = { roomId: string; userId: string };
type MessagePayload = {
  roomId: string;
  userId: string;
  content?: string;
  messageType?: "TEXT" | "FILE";
  attachments?: Array<{
    id: string;
    url: string;
    name: string;
    mimeType: string;
    size?: number;
  }>;
};

const registerEvents = (socket: Socket) => {
  socket.on("join_room", (payload: JoinPayload) => {
    if (!payload?.roomId) return;
    socket.join(payload.roomId);
    socket.to(payload.roomId).emit("presence:update", {
      userId: payload.userId,
      status: "online",
    });
  });

  socket.on("leave_room", (payload: JoinPayload) => {
    if (!payload?.roomId) return;
    socket.leave(payload.roomId);
    socket.to(payload.roomId).emit("presence:update", {
      userId: payload.userId,
      status: "offline",
    });
  });

  socket.on("typing", ({ roomId, userId }: JoinPayload) => {
    if (!roomId) return;
    socket.to(roomId).emit("typing", { roomId, userId });
  });

  socket.on("message", (payload: MessagePayload) => {
    if (!payload?.roomId) return;
    socket.to(payload.roomId).emit("message:new", payload);
  });
};

export const getIO = (server: HTTPServer) => {
  const srv = server as ServerWithIO;

  if (srv.io) return srv.io;

  const io = new IOServer(srv, {
    path: "/api/socket",
    cors: {
      origin: process.env.NEXT_PUBLIC_SOCKET_URL ?? "*",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", registerEvents);

  srv.io = io;
  return io;
};
