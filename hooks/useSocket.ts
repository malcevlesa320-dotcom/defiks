"use client";

import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";

type UseSocketOptions = {
  roomId?: string;
  userId?: string;
  onMessage?: (payload: any) => void;
  onTyping?: (payload: any) => void;
  onPresence?: (payload: any) => void;
};

const SOCKET_PATH = "/api/socket";
const SOCKET_URL =
  (typeof window !== "undefined" &&
    process.env.NEXT_PUBLIC_SOCKET_URL) ||
  undefined;

export function useSocket({
  roomId,
  userId,
  onMessage,
  onTyping,
  onPresence,
}: UseSocketOptions) {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const socket = io(SOCKET_URL ?? "", {
      path: SOCKET_PATH,
      transports: ["websocket"],
      autoConnect: false,
    });

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    socket.on("message:new", (payload) => onMessage?.(payload));
    socket.on("typing", (payload) => onTyping?.(payload));
    socket.on("presence:update", (payload) => onPresence?.(payload));

    socket.connect();
    socketRef.current = socket;

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [onMessage, onPresence, onTyping]);

  useEffect(() => {
    if (!socketRef.current || !roomId || !userId) return;
    socketRef.current.emit("join_room", { roomId, userId });
    return () => {
      socketRef.current?.emit("leave_room", { roomId, userId });
    };
  }, [roomId, userId]);

  const sendMessage = (payload: {
    roomId: string;
    content?: string;
    messageType?: "TEXT" | "FILE";
    attachments?: any[];
  }) => {
    if (!socketRef.current) return;
    socketRef.current.emit("message", { ...payload, userId });
  };

  const sendTyping = (roomIdToNotify: string) => {
    if (!socketRef.current || !userId) return;
    socketRef.current.emit("typing", { roomId: roomIdToNotify, userId });
  };

  return {
    connected,
    sendMessage,
    sendTyping,
  };
}
