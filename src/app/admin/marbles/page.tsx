// TEST PROTOTYPE (2026-11-15): admin page for client self-service
// marble adding, TABLES scene only. Plain route outside [locale] —
// no i18n needed, French UI. The password gate is server-side only
// (see src/app/actions/adminMarbles.ts); this page only reads the
// httpOnly cookie to decide which UI to render.

import { isAdminAuthenticated } from "@/app/actions/adminMarbles";
import AdminLogin from "@/components/admin/AdminLogin";
import MarbleAdmin from "@/components/admin/MarbleAdmin";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin — Ajouter un marbre (PROTOTYPE DE TEST)",
  robots: { index: false, follow: false },
};

export default async function AdminMarblesPage() {
  const authenticated = await isAdminAuthenticated();

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-24 md:px-8">
      <div className="rounded-2xl border-2 border-dashed border-brand-orange/60 bg-brand-orange/5 px-5 py-4">
        <p className="text-sm font-bold uppercase tracking-wide text-brand-orange">
          Prototype de test — pas le système final
        </p>
        <p className="mt-1 text-sm leading-relaxed text-brand-dark/75">
          Cette page permet d&apos;ajouter un marbre à la scène{" "}
          <strong>Tables</strong> sans toucher au code : on choisit une
          texture, le calque est généré dans le navigateur (détourage de
          la texture sur le plateau), puis publié dans le stockage Blob et
          la page Tables le propose au prochain chargement — sans
          redéploiement. La cuisine n&apos;est pas concernée. En
          production, la génération utilisera l&apos;IA au lieu de ce
          détourage, pour la même qualité que les 62 marbres actuels.
        </p>
      </div>

      <h1 className="mt-8 font-display text-3xl font-bold text-brand-dark">
        Ajouter un marbre — Tables
      </h1>

      {authenticated ? <MarbleAdmin /> : <AdminLogin />}
    </main>
  );
}
