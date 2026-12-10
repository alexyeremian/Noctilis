import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { landingFor, sanitizeNext } from "@/lib/auth/doors";
import { oauthAvailability } from "@/lib/auth/oauth";
import { getSession } from "@/lib/auth/session";
import { isAccountRole } from "@/lib/auth/types";

export const metadata: Metadata = {
  title: "Entrer",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ConnexionPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; ensuite?: string; erreur?: string }>;
}) {
  const params = await searchParams;
  const ensuite = sanitizeNext(params.ensuite);
  const viewer = await getSession();
  if (viewer?.onboarded) redirect(landingFor(viewer.role, ensuite));
  if (viewer) redirect("/bienvenue");

  return (
    <AuthScreen
      initialRole={isAccountRole(params.role) ? params.role : null}
      ensuite={ensuite}
      errorCode={params.erreur ?? null}
      providers={oauthAvailability()}
    />
  );
}
