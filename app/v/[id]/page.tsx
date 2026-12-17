import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TourPlayer } from "@/components/agency/TourPlayer";
import { fetchPublicTour } from "@/lib/supabase/public";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tour = await fetchPublicTour((await params).id);
  if (!tour) return { title: "Visite introuvable" };
  return {
    title: tour.title,
    description: `Visite 3D de « ${tour.title} »${tour.agency_name ? `, proposée par ${tour.agency_name}` : ""}.`,
  };
}

/**
 * Page publique d'une visite : lien de partage et contenu des intégrations (iframe).
 * Plein écran, sans l'en-tête du site.
 */
export default async function PublicTourPage({ params }: Props) {
  const tour = await fetchPublicTour((await params).id);
  if (!tour) notFound();
  return (
    <main className="h-[100svh] w-full bg-ink text-bone">
      <TourPlayer tour={tour} />
    </main>
  );
}
