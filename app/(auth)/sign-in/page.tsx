"use client";

import { FormEvent, useState } from "react";
import { signIn } from "next-auth/react";

export default function SignInPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus("sending");
    const res = await signIn("email", { email, redirect: false });
    if (res?.ok) {
      setStatus("sent");
    } else {
      setStatus("error");
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-xl bg-white shadow p-6 space-y-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-slate-900">
            Вход в Defiks
          </h1>
          <p className="text-sm text-slate-600">
            Введите email — отправим magic link.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="block text-sm font-medium text-slate-700">
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 shadow-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
              placeholder="you@example.com"
            />
          </label>
          <button
            type="submit"
            disabled={status === "sending"}
            className="w-full rounded-lg bg-slate-900 px-4 py-2 text-white font-medium shadow-sm hover:bg-slate-800 disabled:opacity-60"
          >
            {status === "sending" ? "Отправляем..." : "Получить ссылку"}
          </button>
          {status === "sent" && (
            <p className="text-sm text-green-700">
              Проверите почту — ссылка отправлена.
            </p>
          )}
          {status === "error" && (
            <p className="text-sm text-red-700">
              Не удалось отправить ссылку. Проверьте почту и попробуйте снова.
            </p>
          )}
        </form>
      </div>
    </main>
  );
}
