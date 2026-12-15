"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Vrai quand le projet Supabase d'Immersa est renseigné (variables d'environnement). */
export const supabaseConfigured = Boolean(url && key);

let client: SupabaseClient | null = null;

/**
 * Client Supabase du navigateur (espace agence). La session est gardée dans le
 * navigateur ; toutes les règles d'accès sont appliquées par la base (RLS).
 */
export function getSupabase(): SupabaseClient {
  if (!url || !key) throw new Error("Supabase n'est pas configuré (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).");
  client ??= createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } });
  return client;
}
