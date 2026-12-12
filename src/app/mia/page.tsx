import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MiaStudio } from "@/components/mia/MiaStudio";
import { getSession } from "@/lib/auth/session";
import { listProjects } from "@/lib/mia/store";

export const metadata: Metadata = {
  title: "Mia",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function MiaPage() {
  const viewer = await getSession();
  if (!viewer) redirect("/connexion");
  const projects = (await listProjects(viewer.userId)).map((item) => ({
    id: item.id,
    title: item.title,
    updatedAt: item.updatedAt,
  }));
  return (
    <div className="h-[calc(100vh-4rem)]">
      <MiaStudio initialProjects={projects} />
    </div>
  );
}
