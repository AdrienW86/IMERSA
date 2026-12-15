import { createClient } from "@supabase/supabase-js";
import type { PublicTour } from "@/lib/tours";

/**
 * Lecture côté serveur d'une visite prête, pour sa page publique (lien de partage
 * et intégration). Passe par la fonction `get_public_tour` : aucune liste de visites
 * n'est exposée.
 */
export async function fetchPublicTour(id: string): Promise<PublicTour | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await supabase.rpc("get_public_tour", { tour_id: id });
  if (error) {
    console.error("[IMERSA] Lecture de la visite", error.message);
    return null;
  }
  const row = (data as PublicTour[] | null)?.[0];
  return row?.scan_url && row.view ? row : null;
}
