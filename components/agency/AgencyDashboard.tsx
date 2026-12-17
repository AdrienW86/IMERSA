"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { getSupabase, supabaseConfigured } from "@/lib/supabase/client";
import { embedCode, statusLabel, tourUrl, type Tour } from "@/lib/tours";
import { AuthForm } from "./AuthForm";
import { useSession } from "./useSession";

const COLUMNS = "id, title, status, frame_count, progress, stage, scan_url, view, error, created_at, ready_at";

/** Espace agence : connexion, liste des visites, partage. */
export function AgencyDashboard() {
  const { session, member, loading } = useSession();

  if (!supabaseConfigured) return <NotConfigured />;
  if (loading) return <p className="text-bone/50">Chargement…</p>;
  if (!session) {
    return (
      <>
        <p className="mb-12 max-w-2xl leading-relaxed text-bone/65">
          Connectez-vous pour créer vos visites : filmez le bien avec votre téléphone, envoyez la vidéo, IMERSA vous
          renvoie une visite 3D à partager et à intégrer à votre site.
        </p>
        <AuthForm />
      </>
    );
  }

  return (
    <>
      <div className="mb-14 flex flex-wrap items-center justify-between gap-6">
        <p className="text-bone/60">
          {member?.agency_name || session.user.email}
          <button
            type="button"
            onClick={() => void getSupabase().auth.signOut()}
            className="ml-4 text-sm text-bone/40 underline-offset-4 hover:text-bone hover:underline"
          >
            Se déconnecter
          </button>
        </p>
        {member?.approved && (
          <Link href="/espace/nouvelle" className="btn btn-solid">
            Nouvelle visite
          </Link>
        )}
      </div>
      {member && !member.approved && (
        <p role="status" className="mb-12 max-w-2xl border-l border-sand/60 pl-5 leading-relaxed text-sand">
          Votre compte est créé. Il sera activé par l’équipe IMERSA sous peu ; vous pourrez alors créer vos visites.
        </p>
      )}
      <TourList />
    </>
  );
}

function TourList() {
  const [tours, setTours] = useState<Tour[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await getSupabase().from("tours").select(COLUMNS).order("created_at", { ascending: false });
    if (error) setError(error.message);
    else setTours(data as Tour[]);
  }, []);

  useEffect(() => {
    // Premier chargement, différé pour ne pas déclencher de rendu pendant l'effet.
    const first = setTimeout(load, 0);
    return () => clearTimeout(first);
  }, [load]);

  // Suivi du calcul : actualisation régulière tant qu'une visite est en cours.
  const pending = tours?.some((t) => t.status === "queued" || t.status === "processing");
  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [pending, load]);

  async function remove(tour: Tour) {
    if (!window.confirm(`Supprimer la visite « ${tour.title} » ?`)) return;
    const { error } = await getSupabase().from("tours").delete().eq("id", tour.id);
    if (error) setError(error.message);
    else void load();
  }

  if (error) return <p className="text-sm text-[#e8a48a]">{error}</p>;
  if (!tours) return <p className="text-bone/50">Chargement des visites…</p>;
  if (tours.length === 0) return <p className="text-bone/50">Aucune visite pour l’instant.</p>;

  return (
    <ul className="flex flex-col divide-y divide-bone/10 border-y border-bone/10">
      {tours.map((tour) => (
        <li key={tour.id} className="py-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="display text-3xl">{tour.title}</h2>
            <span className="text-xs uppercase tracking-[0.25em] text-sand">{statusLabel[tour.status]}</span>
          </div>
          <p className="mt-2 text-sm text-bone/45">
            Créée le {new Date(tour.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
            {tour.frame_count > 0 && ` · ${tour.frame_count} photos`}
          </p>

          {tour.status === "processing" && (
            <div className="mt-5 max-w-md">
              <p className="text-sm text-bone/60">{tour.stage ?? "Calcul"}…</p>
              <span className="mt-2 block h-px w-full bg-bone/15">
                <span className="block h-px bg-bone/70 transition-[width]" style={{ width: `${Math.round(tour.progress * 100)}%` }} />
              </span>
            </div>
          )}
          {tour.status === "queued" && (
            <p className="mt-5 text-sm text-bone/60">La visite sera calculée dès que possible (30 à 60 minutes de calcul).</p>
          )}
          {tour.status === "uploading" && (
            <p className="mt-5 text-sm text-bone/60">L’envoi des photos n’est pas allé jusqu’au bout. Supprimez la visite et recommencez.</p>
          )}
          {tour.status === "failed" && (
            <p className="mt-5 text-sm text-[#e8a48a]">{tour.error ?? "Le calcul a échoué."}</p>
          )}
          {tour.status === "ready" && <ShareBox tour={tour} />}

          {tour.status !== "processing" && (
            <button
              type="button"
              onClick={() => void remove(tour)}
              className="mt-6 text-xs uppercase tracking-[0.25em] text-bone/35 hover:text-[#e8a48a]"
            >
              Supprimer
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

function ShareBox({ tour }: { tour: Tour }) {
  const [origin] = useState(() => (typeof window === "undefined" ? "" : window.location.origin));
  const [copied, setCopied] = useState<string | null>(null);
  const link = tourUrl(origin, tour.id);
  const code = embedCode(origin, tour.id, tour.title);

  const copy = async (what: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(what);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="mt-6 grid gap-6 md:grid-cols-[auto_1fr] md:items-start">
      <div className="flex flex-wrap gap-3">
        <a href={link} target="_blank" rel="noreferrer" className="btn btn-solid">
          Ouvrir
        </a>
        <button type="button" onClick={() => void copy("link", link)} className="btn btn-ghost">
          {copied === "link" ? "Lien copié" : "Copier le lien"}
        </button>
        <button type="button" onClick={() => void copy("code", code)} className="btn btn-ghost">
          {copied === "code" ? "Code copié" : "Code d’intégration"}
        </button>
      </div>
      <code className="block overflow-x-auto whitespace-nowrap rounded bg-graphite px-4 py-3 text-xs text-bone/55">{code}</code>
    </div>
  );
}

function NotConfigured() {
  return (
    <p className="max-w-2xl leading-relaxed text-bone/65">
      L’espace agence n’est pas encore activé sur ce site : renseignez NEXT_PUBLIC_SUPABASE_URL et
      NEXT_PUBLIC_SUPABASE_ANON_KEY (voir docs/CREATION-VISITES.md).
    </p>
  );
}
