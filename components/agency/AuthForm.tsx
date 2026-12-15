"use client";

import { useId, useState } from "react";
import { getSupabase } from "@/lib/supabase/client";

/** Connexion et création de compte agence (e-mail et mot de passe). */
export function AuthForm() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "info"; text: string } | null>(null);
  const ids = { email: useId(), password: useId(), agency: useId() };

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const agency = String(form.get("agency") ?? "").trim();
    setBusy(true);
    setMessage(null);
    const supabase = getSupabase();
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        if (!agency) throw new Error("Indiquez le nom de votre agence.");
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { agency_name: agency }, emailRedirectTo: `${window.location.origin}/espace` },
        });
        if (error) throw error;
        if (!data.session) {
          setMessage({ kind: "info", text: "Compte créé. Confirmez votre adresse avec le lien reçu par e-mail, puis connectez-vous." });
          setMode("login");
        }
      }
    } catch (error) {
      const text = error instanceof Error ? translate(error.message) : "Une erreur est survenue.";
      setMessage({ kind: "error", text });
    } finally {
      setBusy(false);
    }
  }

  const field = "border-b border-bone/25 bg-transparent py-3 text-lg text-bone outline-none transition-colors focus:border-bone";
  const label = "text-xs uppercase tracking-[0.25em] text-bone/60";

  return (
    <form onSubmit={onSubmit} className="flex max-w-md flex-col gap-8">
      {mode === "signup" && (
        <div className="flex flex-col gap-2">
          <label htmlFor={ids.agency} className={label}>Agence</label>
          <input id={ids.agency} name="agency" autoComplete="organization" required maxLength={120} className={field} />
        </div>
      )}
      <div className="flex flex-col gap-2">
        <label htmlFor={ids.email} className={label}>E-mail</label>
        <input id={ids.email} name="email" type="email" autoComplete="email" required className={field} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={ids.password} className={label}>Mot de passe</label>
        <input
          id={ids.password}
          name="password"
          type="password"
          minLength={8}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          required
          className={field}
        />
      </div>
      {message && (
        <p role="status" className={message.kind === "error" ? "text-sm text-[#e8a48a]" : "text-sm text-sand"}>
          {message.text}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-6">
        <button type="submit" disabled={busy} className="btn btn-solid disabled:opacity-50">
          {mode === "login" ? "Se connecter" : "Créer le compte"}
        </button>
        <button
          type="button"
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setMessage(null);
          }}
          className="text-sm text-bone/60 underline-offset-4 hover:text-bone hover:underline"
        >
          {mode === "login" ? "Créer un compte agence" : "J’ai déjà un compte"}
        </button>
      </div>
    </form>
  );
}

function translate(message: string) {
  if (/invalid login credentials/i.test(message)) return "E-mail ou mot de passe incorrect.";
  if (/email not confirmed/i.test(message)) return "Confirmez d’abord votre adresse avec le lien reçu par e-mail.";
  if (/already registered/i.test(message)) return "Un compte existe déjà avec cette adresse.";
  if (/password should be at least/i.test(message)) return "Le mot de passe doit contenir au moins 8 caractères.";
  if (/rate limit/i.test(message)) return "Trop de tentatives. Réessayez dans quelques minutes.";
  return message;
}
