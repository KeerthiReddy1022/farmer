import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { CropDetailClient } from "@/components/crops/CropDetailClient";

export const instant = false;

export default async function CropDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const { id } = await params;

  return <CropDetailClient cropId={id} farmer={session} />;
}
