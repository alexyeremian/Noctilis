import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingForm } from "@/components/auth/OnboardingForm";
import { landingFor } from "@/lib/auth/doors";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Votre place",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function BienvenuePage() {
  const viewer = await getSession();
  if (!viewer) redirect("/connexion");
  if (viewer.onboarded) redirect(landingFor(viewer.role, null));
  return <OnboardingForm role={viewer.role} />;
}
