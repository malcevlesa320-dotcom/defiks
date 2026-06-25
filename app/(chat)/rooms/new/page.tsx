"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function NewRoomPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    setLoading(false);
    if (!res.ok) {
      setError("Не удалось создать комнату");
      return;
    }
    const data = await res.json();
    router.push(`/rooms/${data.room.id}`);
  };

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-10">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Новая комната
          </h1>
          <p className="text-sm text-slate-600">
            Задайте имя и создайте группу.
          </p>
        </div>
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <label className="block text-sm font-medium text-slate-700">
            Название
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например, Команда"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
            />
          </label>
          {error && <p className="text-sm text-red-700">{error}</p>}
          <button
            onClick={handleCreate}
            disabled={loading}
            className="rounded-lg bg-slate-900 px-4 py-2 text-white text-sm shadow-sm hover:bg-slate-800 disabled:opacity-60"
          >
            {loading ? "Создание..." : "Создать"}
          </button>
        </div>
      </div>
    </main>
  );
}
