-- ============================================================
-- DukaLangu — SMS ZINAZOJITUMA ZA ADMIN
--
-- Jedwali hili linahifadhi SMS ambazo admin anaziunda mwenyewe:
-- anaandika ujumbe, anachagua walengwa, anachagua ratiba.
-- Cron ya kila siku (api/payments.js?action=sms_otomatiki_cron)
-- inapitia jedwali hili na kutuma zinazostahili leo.
--
-- Endesha faili hili zima kwenye Supabase SQL Editor.
-- Ukimaliza, FUTA tab hiyo — SQL Editor inahifadhi historia.
-- ============================================================

create table if not exists public.sms_otomatiki (
  id              uuid primary key default gen_random_uuid(),
  jina            text        not null,
  ujumbe          text        not null,
  walengwa        text        not null default 'wote',
  mzunguko        text        not null default 'kila_mwezi',
  tarehe          date,                 -- kwa mzunguko 'mara_moja'
  siku_ya_wiki    smallint,             -- 0 = Jumapili
  tarehe_ya_mwezi smallint,             -- 1..31
  saa             text        not null default '09:00',
  hai             boolean     not null default true,
  -- Kumbukumbu za utumaji
  mwisho_kutumwa  timestamptz,
  mara_ngapi      integer     not null default 0,
  jumla_zilizotumwa integer   not null default 0,
  kosa_la_mwisho  text,
  -- Nani aliiunda
  imeundwa_na     uuid        references public.users(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Vikwazo: data mbovu isiingie hata mtu akipita kwenye UI
alter table public.sms_otomatiki drop constraint if exists sms_otomatiki_mzunguko_chk;
alter table public.sms_otomatiki add constraint sms_otomatiki_mzunguko_chk
  check (mzunguko in ('mara_moja','kila_siku','kila_wiki','kila_mwezi'));

alter table public.sms_otomatiki drop constraint if exists sms_otomatiki_siku_chk;
alter table public.sms_otomatiki add constraint sms_otomatiki_siku_chk
  check (siku_ya_wiki is null or (siku_ya_wiki between 0 and 6));

alter table public.sms_otomatiki drop constraint if exists sms_otomatiki_tarehe_chk;
alter table public.sms_otomatiki add constraint sms_otomatiki_tarehe_chk
  check (tarehe_ya_mwezi is null or (tarehe_ya_mwezi between 1 and 31));

alter table public.sms_otomatiki drop constraint if exists sms_otomatiki_ujumbe_chk;
alter table public.sms_otomatiki add constraint sms_otomatiki_ujumbe_chk
  check (char_length(ujumbe) between 10 and 640);

-- Ratiba inayojirudia lazima iwe na kipimo chake
alter table public.sms_otomatiki drop constraint if exists sms_otomatiki_ratiba_chk;
alter table public.sms_otomatiki add constraint sms_otomatiki_ratiba_chk check (
  (mzunguko = 'mara_moja'  and tarehe is not null) or
  (mzunguko = 'kila_siku') or
  (mzunguko = 'kila_wiki'  and siku_ya_wiki is not null) or
  (mzunguko = 'kila_mwezi' and tarehe_ya_mwezi is not null)
);

create index if not exists sms_otomatiki_hai_idx on public.sms_otomatiki(hai, mzunguko);

-- updated_at ijiweke yenyewe
create or replace function public.dl_sms_otomatiki_updated()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists dl_sms_otomatiki_updated_trg on public.sms_otomatiki;
create trigger dl_sms_otomatiki_updated_trg
  before update on public.sms_otomatiki
  for each row execute function public.dl_sms_otomatiki_updated();

-- ============================================================
-- USALAMA
--
-- anon ni ufunguo wa hadharani — upo ndani ya kila kivinjari
-- kinachofungua dukalangu.com. Chochote anon anachoruhusiwa,
-- dunia nzima inaruhusiwa. SMS zinazojituma zinagusa wateja wote
-- na zinagharimu pesa; hapa anon hana lolote.
-- ============================================================
alter table public.sms_otomatiki enable row level security;

revoke all on public.sms_otomatiki from anon;
grant  select, insert, update, delete on public.sms_otomatiki to authenticated;
grant  all on public.sms_otomatiki to service_role;

-- Ondoa sheria zozote za zamani ili zisibaki zikiruhusu kimya kimya.
-- Sheria za RLS zinaunganishwa kwa OR: moja mbovu inabatilisha nzuri zote.
do $$
declare r record;
begin
  for r in select policyname from pg_policies
           where schemaname='public' and tablename='sms_otomatiki'
  loop
    execute format('drop policy if exists %I on public.sms_otomatiki', r.policyname);
  end loop;
end $$;

-- Admin pekee. `lower(btrim(...))` kwa sababu cheo kinaweza kuwa na
-- nafasi au herufi kubwa kutokana na kuingizwa kwa mkono.
create policy sms_otomatiki_admin on public.sms_otomatiki
  for all to authenticated
  using (
    exists (select 1 from public.users u
            where u.id = auth.uid()
              and lower(btrim(coalesce(u.role,''))) = 'admin')
  )
  with check (
    exists (select 1 from public.users u
            where u.id = auth.uid()
              and lower(btrim(coalesce(u.role,''))) = 'admin')
  );

notify pgrst, 'reload schema';

-- ============================================================
-- KAGUA
-- ============================================================
select
  (select count(*) from pg_policies
     where schemaname='public' and tablename='sms_otomatiki') as sheria,
  (select count(*) from information_schema.role_table_grants
     where table_name='sms_otomatiki' and grantee='anon')      as ruhusa_za_anon,
  (select relrowsecurity from pg_class
     where oid='public.sms_otomatiki'::regclass)               as rls_imewashwa;
-- Inatakiwa: sheria = 1, ruhusa_za_anon = 0, rls_imewashwa = true
