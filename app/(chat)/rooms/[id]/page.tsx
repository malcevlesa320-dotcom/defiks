"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useSocket } from "@/hooks/useSocket";

type Message = {
  id: string;
  content: string | null;
  createdAt: string;
  senderId: string;
  sender?: { name?: string | null };
  attachments?: Array<{
    id: string;
    url: string;
    name: string;
    mimeType: string;
  }>;
};

export default function RoomPage() {
  const params = useParams<{ id: string }>();
  const roomId = params.id;
  const { data: session } = useSession();
  const userId = session?.user?.id;

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [uploading, setUploading] = useState(false);

  const { sendMessage, sendTyping, connected } = useSocket({
    roomId,
    userId,
    onMessage: (payload) => {
      setMessages((prev) => [...prev, payload]);
    },
  });

  useEffect(() => {
    const load = async () => {
      const res = await fetch(`/api/messages?roomId=${roomId}`);
      if (!res.ok) return;
      const data = await res.json();
      setMessages(data.messages ?? []);
    };
    if (roomId) load();
  }, [roomId]);

  const sortedMessages = useMemo(
    () =>
      [...messages].sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      ),
    [messages],
  );

  const handleSend = async () => {
    if (!input.trim() || !roomId) return;
    const optimistic: Message = {
      id: crypto.randomUUID(),
      content: input,
      createdAt: new Date().toISOString(),
      senderId: userId ?? "me",
      sender: { name: session?.user?.email ?? "Вы" },
    };
    setMessages((prev) => [...prev, optimistic]);
    sendMessage({ roomId, content: input });
    setInput("");
    await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId, content: input }),
    });
  };

  const handleUpload = async (file: File) => {
    if (!file || !roomId) return;
    setUploading(true);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/upload", {
      method: "POST",
      body: form,
    });
    setUploading(false);
    if (!res.ok) return;
    const data = await res.json();
    await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roomId,
        messageType: "FILE",
        attachments: [
          {
            url: data.url,
            name: data.name,
            mimeType: data.mimeType,
            size: data.size,
          },
        ],
      }),
    });
  };

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-8">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-slate-900">Комната</h1>
          <span
            className={`text-sm ${connected ? "text-green-600" : "text-slate-500"}`}
          >
            {connected ? "Online" : "Offline"}
          </span>
        </div>
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-2 max-h-[60vh] overflow-y-auto">
            {sortedMessages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col rounded-lg px-3 py-2 ${
                  m.senderId === userId
                    ? "self-end bg-slate-900 text-white"
                    : "self-start bg-slate-100 text-slate-900"
                }`}
              >
                <span className="text-xs opacity-80">
                  {m.sender?.name ?? m.senderId}
                </span>
                <span className="text-sm whitespace-pre-wrap">
                  {m.content ?? "Вложение"}
                </span>
                {m.attachments?.length ? (
                  <div className="mt-2 space-y-1">
                    {m.attachments.map((a) => (
                      <a
                        key={a.id}
                        href={a.url}
                        className="text-xs underline text-slate-200"
                        target="_blank"
                      >
                        {a.name} ({a.mimeType})
                      </a>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <input
              className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
              placeholder="Сообщение..."
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (roomId) sendTyping(roomId);
              }}
            />
            <button
              onClick={handleSend}
              className="rounded-lg bg-slate-900 px-4 py-2 text-white text-sm shadow-sm hover:bg-slate-800"
            >
              Отправить
            </button>
            <label className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 shadow-sm hover:border-slate-300 cursor-pointer">
              {uploading ? "Загрузка..." : "Вложение"}
              <input
                type="file"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleUpload(f);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </div>
      </div>
    </main>
  );
}
