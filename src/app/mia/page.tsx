import type { Metadata } from "next";
import { MiaWorkspace } from "@/components/mia/MiaWorkspace";
import { getSession } from "@/lib/auth/session";
import { listProjects } from "@/lib/mia/store";

export const metadata: Metadata = {
  title: "Mia",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function MiaPage() {
  const viewer = await getSession();
  const projects = viewer
    ? (await listProjects(viewer.userId)).map((item) => ({
        id: item.id,
        title: item.title,
        updatedAt: item.updatedAt,
      }))
    : [];
  return (
    <div className="relative h-[calc(100vh-4rem)]">
      <MiaWorkspace initialProjects={projects} />
    </div>
  );
}
