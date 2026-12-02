// TEST PROTOTYPE (2026-11-15): admin password gate. The password is
// checked server-side only (loginAdmin in src/app/actions/adminMarbles.ts)
// and never reaches the client.

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { loginAdmin } from "@/app/actions/adminMarbles";

export default function AdminLogin() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="mt-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5"
      onSubmit={async (event) => {
        event.preventDefault();
        setError(null);
        setBusy(true);
        const result = await loginAdmin(new FormData(event.currentTarget));
        setBusy(false);
        if (result.ok) {
          router.refresh();
        } else {
          setError(result.error ?? "Erreur inconnue.");
        }
      }}
    >
      <label
        htmlFor="admin-password"
        className="block text-sm font-semibold text-brand-dark"
      >
        Mot de passe admin
      </label>
      <input
        id="admin-password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        className="mt-2 w-full rounded-xl border border-black/15 px-4 py-2.5 text-brand-dark outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/30"
        placeholder="••••••••"
      />
      {error ? (
        <p className="mt-3 text-sm font-medium text-red-700">{error}</p>
      ) : null}
      <button
        type="submit"
        disabled={busy}
        className="mt-4 rounded-full bg-brand-dark px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-orange disabled:opacity-50"
      >
        {busy ? "Vérification…" : "Se connecter"}
      </button>
    </form>
  );
}
