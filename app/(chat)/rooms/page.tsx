"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Room = {
  id: string;
  name: string | null;
  type: string;
  members: { userId: string }[];
  messages: { id: string; content: string | null; createdAt: string }[];
};

export default function RoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/rooms", { cache: "no-store" });
        if (!res.ok) throw new Error("Failed to load rooms");
        const data = await res.json();
        setRooms(data.rooms ?? []);
      } catch (e) {
        setError("Не удалось загрузить комнаты");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Комнаты</h1>
            <p className="text-sm text-slate-600">
              Список доступных комнат и личных чатов.
            </p>
          </div>
          <Link
            href="/rooms/new"
            className="rounded-lg bg-slate-900 px-3 py-2 text-white text-sm shadow-sm hover:bg-slate-800"
          >
            Новая комната
          </Link>
        </div>
        {loading && <p className="text-slate-600">Загрузка...</p>}
        {error && <p className="text-red-700">{error}</p>}
        {!loading && !rooms.length && (
          <p className="text-slate-600">Пока нет комнат</p>
        )}
        <div className="grid gap-3">
          {rooms.map((room) => {
            const last = room.messages?.[0];
            return (
              <Link
                key={room.id}
                href={`/rooms/${room.id}`}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-slate-300"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      {room.name ?? "Без названия"}
                    </h2>
                    <p className="text-xs uppercase text-slate-500">
                      {room.type}
                    </p>
                  </div>
                  <span className="text-xs text-slate-500">
                    {room.members.length} участников
                  </span>
                </div>
                {last && (
                  <p className="mt-2 line-clamp-1 text-sm text-slate-600">
                    {last.content ?? "Вложение"}
                  </p>
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </main>
  );
}
