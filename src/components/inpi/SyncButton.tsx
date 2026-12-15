"use client";

import { useState } from "react";

export function SyncButton({ label }: { label: string }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    setNote("");
    try {
      const response = await fetch("/api/inpi/sync", { method: "POST" });
      const payload = (await response.json()) as { note?: string; error?: string; discovered?: number; stored?: number };
      if (!response.ok) {
        setNote(payload.error ?? "La récupération n'a pas abouti.");
        return;
      }
      setNote(payload.note ?? "Lot enregistré.");
      window.location.reload();
    } catch {
      setNote("La récupération n'a pas abouti.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={run}
        disabled={busy}
        className="rounded-full border border-white/15 px-4 py-2 text-sm text-white disabled:opacity-50"
      >
        {busy ? "Récupération…" : label}
      </button>
      {note ? <p className="text-sm text-slate-400">{note}</p> : null}
    </div>
  );
}
