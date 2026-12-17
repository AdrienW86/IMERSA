-- Création de visites par les agences : comptes, visites, stockage des captures et des scans.
--
-- Parcours d'une visite :
--   uploading  l'agence crée la visite et envoie les photos extraites de sa vidéo
--   queued     envoi terminé (submit_tour), en attente du programme de calcul
--   processing le programme de calcul l'a prise (claim_tour)
--   ready      scan 3D disponible, visite publique par son lien
--   failed     échec, message dans `error`

create type public.tour_status as enum ('uploading', 'queued', 'processing', 'ready', 'failed');

-- Comptes agences. Un compte doit être validé (approved = true, depuis le tableau de bord
-- Supabase) avant de pouvoir créer des visites : le calcul tourne sur une seule machine.
create table public.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  agency_name text not null default '',
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.members enable row level security;

create policy "Chaque membre lit sa fiche"
  on public.members for select to authenticated
  using (user_id = (select auth.uid()));

create function public.handle_new_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.members (user_id, agency_name)
  values (new.id, coalesce(left(new.raw_user_meta_data ->> 'agency_name', 120), ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_member();

create table public.tours (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  status public.tour_status not null default 'uploading',
  frame_count integer not null default 0 check (frame_count between 0 and 600),
  -- Avancement du calcul (0 à 1) et étape en cours, affichés à l'agence.
  progress real not null default 0,
  stage text,
  -- Fichier du scan (URL publique) et réglages de la marche libre :
  -- { "start": [x, y, z], "yaw": degrés, "bounds": [minX, minZ, maxX, maxZ] }
  scan_url text,
  view jsonb,
  error text,
  worker text,
  claimed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  ready_at timestamptz
);

create index tours_owner_idx on public.tours (owner, created_at desc);
create index tours_queue_idx on public.tours (status, created_at) where status in ('queued', 'processing');

alter table public.tours enable row level security;

create policy "Une agence lit ses visites"
  on public.tours for select to authenticated
  using (owner = (select auth.uid()));

create policy "Une agence validée crée une visite"
  on public.tours for insert to authenticated
  with check (
    owner = (select auth.uid())
    and status = 'uploading'
    and frame_count = 0
    and scan_url is null and view is null and worker is null
    and exists (select 1 from public.members m where m.user_id = (select auth.uid()) and m.approved)
  );

create policy "Une agence supprime ses visites"
  on public.tours for delete to authenticated
  using (owner = (select auth.uid()) and status <> 'processing');

-- Aucune modification directe : seul le titre se change, et l'envoi se valide par submit_tour.
create policy "Une agence renomme ses visites"
  on public.tours for update to authenticated
  using (owner = (select auth.uid()))
  with check (owner = (select auth.uid()));
revoke update on public.tours from authenticated, anon;
grant update (title) on public.tours to authenticated;

create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tours_touch before update on public.tours
  for each row execute function public.touch_updated_at();

-- Fin de l'envoi des photos : la visite passe en file d'attente.
create function public.submit_tour(tour_id uuid, frames integer)
returns public.tours
language plpgsql
security definer
set search_path = ''
as $$
declare
  t public.tours;
begin
  if frames < 20 or frames > 600 then
    raise exception 'Nombre de photos invalide (%)', frames;
  end if;
  update public.tours
     set status = 'queued', frame_count = frames, progress = 0, stage = null, error = null
   where id = tour_id
     and owner = (select auth.uid())
     and status in ('uploading', 'failed')
  returning * into t;
  if t.id is null then
    raise exception 'Visite introuvable ou déjà envoyée';
  end if;
  return t;
end;
$$;

revoke execute on function public.submit_tour(uuid, integer) from public, anon;
grant execute on function public.submit_tour(uuid, integer) to authenticated;

-- Le programme de calcul prend la plus ancienne visite en attente. Une visite restée
-- « processing » plus de 4 heures (machine éteinte en plein calcul) est reprise.
create function public.claim_tour(worker_name text)
returns setof public.tours
language sql
security definer
set search_path = ''
as $$
  update public.tours
     set status = 'processing', worker = worker_name, claimed_at = now(),
         progress = 0, stage = 'Démarrage', error = null
   where id = (
     select id from public.tours
      where status = 'queued'
         or (status = 'processing' and claimed_at < now() - interval '4 hours')
      order by created_at
      limit 1
      for update skip locked
   )
  returning *;
$$;

revoke execute on function public.claim_tour(text) from public, anon, authenticated;
grant execute on function public.claim_tour(text) to service_role;

-- Lecture publique d'une visite prête, par son identifiant (lien de partage et intégration).
-- Pas de politique de lecture publique sur la table : on ne peut pas lister les visites.
create function public.get_public_tour(tour_id uuid)
returns table (id uuid, title text, scan_url text, view jsonb, agency_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select t.id, t.title, t.scan_url, t.view, m.agency_name
    from public.tours t
    left join public.members m on m.user_id = t.owner
   where t.id = tour_id and t.status = 'ready';
$$;

revoke execute on function public.get_public_tour(uuid) from public;
grant execute on function public.get_public_tour(uuid) to anon, authenticated;

-- Stockage.
--   captures : photos extraites des vidéos, privées, rangées par <agence>/<visite>/0001.jpg,
--              supprimées par le programme de calcul une fois la visite prête.
--   scans    : scans 3D compressés, lisibles par tous (le lien de la visite suffit).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('captures', 'captures', false, 10485760, array['image/jpeg']),
  ('scans', 'scans', true, 52428800, null)
on conflict (id) do nothing;

create policy "Une agence envoie les photos de ses visites"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'captures'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.tours t
       where t.id::text = (storage.foldername(name))[2]
         and t.owner = (select auth.uid())
         and t.status in ('uploading', 'failed')
    )
  );

-- Nécessaire pour renvoyer une photo (upsert) après une coupure réseau.
create policy "Une agence relit ses photos"
  on storage.objects for select to authenticated
  using (bucket_id = 'captures' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Une agence remplace ses photos"
  on storage.objects for update to authenticated
  using (bucket_id = 'captures' and (storage.foldername(name))[1] = (select auth.uid())::text);
