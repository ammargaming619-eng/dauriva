-- DAURIVA Supabase Schema & RLS Policies
-- Jalankan seluruh skrip ini di Supabase SQL Editor.

create extension if not exists pgcrypto;

-- 1. Tabel Log Aktivitas Pemilahan & Unggah Karya
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_name text not null default 'Kontributor Warga/Siswa',
  affiliation text not null default 'Bantul',
  activity_type text not null default 'Scan AI',
  material text not null default 'Sampah Terpilah',
  weight_kg numeric(5,2) not null default 0,
  points int not null default 0,
  status text not null default 'Terverifikasi AI',
  created_at timestamptz not null default now()
);

-- 2. Tabel Galeri Karya Pameran Virtual 3D
create table if not exists public.gallery_crafts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  creator_name text not null,
  material text not null default 'Botol PET',
  image_url text,
  curator_note text,
  likes int not null default 0,
  is_featured boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3. Tabel Kuota Harian Mitra Bank Sampah & TPS3R
create table if not exists public.partners_quota (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  category text not null default 'Bank Sampah',
  lat double precision not null,
  lng double precision not null,
  quota_used_percent int not null default 50,
  status text not null default 'Buka',
  updated_at timestamptz not null default now()
);

-- Aktifkan Row Level Security (RLS)
alter table public.activity_logs enable row level security;
alter table public.gallery_crafts enable row level security;
alter table public.partners_quota enable row level security;

-- Policy akses baca/tulis publik untuk demo & partisipasi warga/sekolah
drop policy if exists "Public read activity_logs" on public.activity_logs;
create policy "Public read activity_logs"
  on public.activity_logs for select
  using (true);

drop policy if exists "Public insert activity_logs" on public.activity_logs;
create policy "Public insert activity_logs"
  on public.activity_logs for insert
  with check (true);

drop policy if exists "Public update activity_logs" on public.activity_logs;
create policy "Public update activity_logs"
  on public.activity_logs for update
  using (true)
  with check (true);

drop policy if exists "Public read gallery_crafts" on public.gallery_crafts;
create policy "Public read gallery_crafts"
  on public.gallery_crafts for select
  using (true);

drop policy if exists "Public insert gallery_crafts" on public.gallery_crafts;
create policy "Public insert gallery_crafts"
  on public.gallery_crafts for insert
  with check (true);

drop policy if exists "Public update gallery_crafts" on public.gallery_crafts;
create policy "Public update gallery_crafts"
  on public.gallery_crafts for update
  using (true)
  with check (true);

drop policy if exists "Public read partners_quota" on public.partners_quota;
create policy "Public read partners_quota"
  on public.partners_quota for select
  using (true);

drop policy if exists "Public insert partners_quota" on public.partners_quota;
create policy "Public insert partners_quota"
  on public.partners_quota for insert
  with check (true);

drop policy if exists "Public update partners_quota" on public.partners_quota;
create policy "Public update partners_quota"
  on public.partners_quota for update
  using (true)
  with check (true);

-- Seed awal mitra Bantul (idempoten)
insert into public.partners_quota (name, category, lat, lng, quota_used_percent, status)
values
  ('Bank Sampah Gemah Ripah Bantul', 'Bank Sampah', -7.8878, 110.3394, 78, 'Buka'),
  ('Bank Sampah Mandiri Sewon', 'Bank Sampah', -7.8565, 110.3545, 40, 'Buka'),
  ('Mitra Kompos & Maggot Panggungharjo', 'Mitra Kompos & Maggot', -7.8435, 110.369, 60, 'Buka'),
  ('Mitra Kompos & Maggot Banguntapan', 'Mitra Kompos & Maggot', -7.826, 110.402, 62, 'Buka'),
  ('Bank Sampah Lintas Winongo', 'Bank Sampah', -7.8295, 110.3465, 90, 'Hampir Penuh'),
  ('Mitra Kompos Sedayu Asri', 'Mitra Kompos & Maggot', -7.855, 110.298, 90, 'Hampir Penuh')
on conflict (name) do nothing;

-- Storage bucket publik 'crafts' untuk foto karya pameran 3D
insert into storage.buckets (id, name, public)
values ('crafts', 'crafts', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read crafts bucket" on storage.objects;
create policy "Public read crafts bucket"
  on storage.objects for select
  using (bucket_id = 'crafts');

drop policy if exists "Public upload crafts bucket" on storage.objects;
create policy "Public upload crafts bucket"
  on storage.objects for insert
  with check (bucket_id = 'crafts');

drop policy if exists "Public update crafts bucket" on storage.objects;
create policy "Public update crafts bucket"
  on storage.objects for update
  using (bucket_id = 'crafts')
  with check (bucket_id = 'crafts');
