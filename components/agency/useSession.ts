"use client";

import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { getSupabase, supabaseConfigured } from "@/lib/supabase/client";

export interface Member {
  agency_name: string;
  approved: boolean;
}

/** Session de l'agence connectée et sa fiche (validation du compte). */
export function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(supabaseConfigured ? undefined : null);
  const [member, setMember] = useState<Member | null>(null);

  useEffect(() => {
    if (!supabaseConfigured) return;
    const supabase = getSupabase();
    void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    let live = true;
    void getSupabase()
      .from("members")
      .select("agency_name, approved")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data }) => live && setMember(data));
    return () => {
      live = false;
    };
  }, [userId]);

  return { session, member: userId ? member : null, loading: session === undefined };
}
