"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { CaptureError, extractFrames, openVideo, type VideoInfo } from "@/lib/capture/extract-frames";
import { getSupabase, supabaseConfigured } from "@/lib/supabase/client";
import { framePath } from "@/lib/tours";
import { AuthForm } from "./AuthForm";
import { useSession } from "./useSession";

type Phase =
  | { step: "choose" }
  | { step: "working"; done: number; total: number }
  | { step: "sent" }
  | { step: "error"; message: string };

const UPLOAD_CONCURRENCY = 3;
const UPLOAD_RETRIES = 4;

/**
 * Création d'une visite depuis le téléphone : l'appareil photo s'ouvre dans le
 * navigateur (aucune application à installer), la vidéo est découpée en photos
 * sur place, et seules les photos sont envoyées.
 */
export function NewTour() {
  const { session, member, loading } = useSession();
  const [phase, setPhase] = useState<Phase>({ step: "choose" });
  const [file, setFile] = useState<File | null>(null);
  const [info, setInfo] = useState<VideoInfo | null>(null);
  const abort = useRef<AbortController | null>(null);
  const ids = { title: useId(), video: useId() };

  // Avertit avant de quitter la page pendant l'envoi.
  const working = phase.step === "working";
  useEffect(() => {
    if (!working) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [working]);

  if (!supabaseConfigured) return <p className="text-bone/60">L’espace agence n’est pas encore activé sur ce site.</p>;
  if (loading) return <p className="text-bone/50">Chargement…</p>;
  if (!session) return <AuthForm />;
  if (member && !member.approved) {
    return <p className="text-sand">Votre compte doit être activé par l’équipe IMERSA avant de créer une visite.</p>;
  }

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] ?? null;
    setFile(picked);
    setInfo(null);
    setPhase({ step: "choose" });
    if (!picked) return;
    try {
      const { info, release } = await openVideo(picked);
      release();
      setInfo(info);
    } catch (error) {
      setFile(null);
      setPhase({ step: "error", message: error instanceof CaptureError ? error.message : "Vidéo illisible." });
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file || !session) return;
    const title = String(new FormData(e.currentTarget).get("title") ?? "").trim();
    if (!title) return;
    const supabase = getSupabase();
    const owner = session.user.id;
    const controller = new AbortController();
    abort.current = controller;
    let wakeLock: WakeLockSentinel | null = null;
    let tourId: string | null = null;

    try {
      wakeLock = await navigator.wakeLock?.request("screen").catch(() => null);
      const { video, info, release } = await openVideo(file);
      setPhase({ step: "working", done: 0, total: info.frames });

      const { data: tour, error } = await supabase.from("tours").insert({ title }).select("id").single();
      if (error || !tour) throw new Error(error?.message ?? "Création de la visite impossible.");
      tourId = tour.id as string;

      // Envoi en parallèle (quelques photos à la fois) pendant la découpe.
      const inFlight = new Set<Promise<void>>();
      let done = 0;
      const upload = async (blob: Blob, index: number) => {
        const path = framePath(owner, tourId!, index);
        for (let attempt = 0; ; attempt++) {
          const { error } = await supabase.storage.from("captures").upload(path, blob, { contentType: "image/jpeg", upsert: true });
          if (!error) break;
          if (attempt >= UPLOAD_RETRIES || controller.signal.aborted) throw new Error(`Envoi interrompu : ${error.message}`);
          await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
        }
        done++;
        setPhase({ step: "working", done, total: info.frames });
      };

      try {
        await extractFrames(
          video,
          info,
          async (blob, index) => {
            const job = upload(blob, index).finally(() => inFlight.delete(job));
            inFlight.add(job);
            if (inFlight.size >= UPLOAD_CONCURRENCY) await Promise.race(inFlight);
          },
          controller.signal,
        );
        await Promise.all(inFlight);
      } finally {
        release();
      }

      const { error: submitError } = await supabase.rpc("submit_tour", { tour_id: tourId, frames: info.frames });
      if (submitError) throw new Error(submitError.message);
      setPhase({ step: "sent" });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        if (tourId) await supabase.from("tours").delete().eq("id", tourId);
        setPhase({ step: "choose" });
      } else {
        setPhase({ step: "error", message: error instanceof Error ? error.message : "Une erreur est survenue." });
      }
    } finally {
      await wakeLock?.release().catch(() => undefined);
      abort.current = null;
    }
  }

  if (phase.step === "sent") {
    return (
      <div role="status" className="border-t border-bone/15 pt-10">
        <p className="display text-4xl">Vidéo envoyée.</p>
        <p className="mt-4 max-w-xl text-bone/65">
          La visite est en file de calcul (30 à 60 minutes). Vous pouvez fermer cette page : elle apparaîtra dans votre
          espace dès qu’elle sera prête.
        </p>
        <Link href="/espace" className="btn btn-solid mt-10">
          Mes visites
        </Link>
      </div>
    );
  }

  const label = "text-xs uppercase tracking-[0.25em] text-bone/60";

  return (
    <div className="grid gap-16 md:grid-cols-[1fr_1fr]">
      <form onSubmit={onSubmit} className="flex flex-col gap-10">
        <div className="flex flex-col gap-2">
          <label htmlFor={ids.title} className={label}>Nom de la visite</label>
          <input
            id={ids.title}
            name="title"
            required
            maxLength={120}
            placeholder="Appartement T3, rue des Lilas"
            disabled={working}
            className="border-b border-bone/25 bg-transparent py-3 text-lg text-bone outline-none placeholder:text-bone/25 focus:border-bone"
          />
        </div>

        <div className="flex flex-col gap-3">
          <span className={label}>Vidéo du bien</span>
          <label
            htmlFor={ids.video}
            className="flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-[6px] border border-dashed border-bone/30 px-6 py-8 text-center transition hover:border-bone/70"
          >
            <span className="display text-2xl">{file ? file.name : "Filmer ou choisir une vidéo"}</span>
            <span className="text-sm text-bone/50">
              {info
                ? `${formatDuration(info.duration)} · ${info.frames} photos seront extraites`
                : "Sur téléphone, l’appareil photo s’ouvre directement."}
            </span>
          </label>
          {/* `capture` ouvre la caméra arrière sur mobile ; sur ordinateur, on choisit un fichier. */}
          <input id={ids.video} type="file" accept="video/*" capture="environment" onChange={onPick} disabled={working} className="sr-only" />
        </div>

        {phase.step === "error" && <p className="text-sm text-[#e8a48a]">{phase.message}</p>}

        {phase.step === "working" ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-bone/70">
              Préparation et envoi des photos : {phase.done} / {phase.total}. Gardez cette page ouverte.
            </p>
            <span className="block h-px w-full bg-bone/15">
              <span className="block h-px bg-bone/70" style={{ width: `${(phase.done / phase.total) * 100}%` }} />
            </span>
            <button type="button" onClick={() => abort.current?.abort()} className="self-start text-sm text-bone/50 hover:text-bone">
              Annuler
            </button>
          </div>
        ) : (
          <button type="submit" disabled={!info} className="btn btn-solid self-start disabled:opacity-40">
            Envoyer
          </button>
        )}
      </form>

      <aside className="text-bone/65">
        <p className="eyebrow">Bien filmer</p>
        <ul className="mt-6 flex list-disc flex-col gap-3 pl-5 leading-relaxed">
          <li>Allumez toutes les lumières, ouvrez les portes intérieures, rangez ce qui bouge.</li>
          <li>Tenez le téléphone à hauteur de poitrine et marchez lentement, sans geste brusque.</li>
          <li>Dans chaque pièce, faites le tour en filmant vers le centre, puis passez à la suivante par la porte.</li>
          <li>Personne dans le champ, pas de miroir filmé de face si possible.</li>
          <li>Comptez 1 à 3 minutes pour un appartement, jusqu’à 6 minutes pour une maison.</li>
        </ul>
      </aside>
    </div>
  );
}

function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m ? `${m} min ${String(s).padStart(2, "0")} s` : `${s} s`;
}
