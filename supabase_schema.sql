-- DAURIVA Supabase Schema & RLS Policies
-- Jalankan seluruh skrip ini di Supabase SQL Editor.

create extension if not exists pgcrypto;

-- 1. Tabel Log Aktivitas Pemilahan & Unggah Karya
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_name text not null default 'Kontributor Warga/Siswa',
  affiliation text not null default 'DIY',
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

-- 3. Tabel Kuota Harian Mitra Bank Sampah & TPS3R Se-DIY
create table if not exists public.partners_quota (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  category text not null default 'Bank Sampah',
  region text not null default 'Bantul',
  lat double precision not null,
  lng double precision not null,
  quota_used_percent int not null default 50,
  max_capacity_kg int not null default 1500,
  current_load_kg int not null default 750,
  manual_closed boolean not null default false,
  validation_source text not null default 'official',
  citizen_report_count int not null default 0,
  status text not null default 'Tersedia',
  updated_at timestamptz not null default now()
);

-- Migrasi aman jika tabel partners_quota versi lama sudah terpasang
alter table public.partners_quota add column if not exists region text default 'Bantul';
alter table public.partners_quota add column if not exists max_capacity_kg int default 1500;
alter table public.partners_quota add column if not exists current_load_kg int default 750;
alter table public.partners_quota add column if not exists manual_closed boolean default false;
alter table public.partners_quota add column if not exists validation_source text default 'official';
alter table public.partners_quota add column if not exists citizen_report_count int default 0;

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

-- Seed awal mitra 5 wilayah DIY (idempoten)
insert into public.partners_quota (name, category, region, lat, lng, quota_used_percent, max_capacity_kg, current_load_kg, manual_closed, validation_source, citizen_report_count, status)
values
  ('Bank Sampah Induk (BSI) Kota Yogyakarta', 'Bank Sampah', 'Kota Yogyakarta', -7.8134, 110.3761, 56, 1500, 840, false, 'pengelola', 0, 'Tersedia'),
  ('TPS3R Nitikan', 'Mitra Kompos & Maggot', 'Kota Yogyakarta', -7.8266, 110.3788, 82, 2500, 2050, false, 'pengelola', 1, 'Hampir Penuh'),
  ('Depo Mandala Krida', 'Mitra Kompos & Maggot', 'Kota Yogyakarta', -7.7959, 110.3847, 97, 2000, 1940, false, 'warga', 3, 'Penuh'),
  ('TPST Tamanmartani (Kalasan)', 'Mitra Kompos & Maggot', 'Sleman', -7.7426, 110.4712, 58, 4000, 2320, false, 'pengelola', 0, 'Tersedia'),
  ('TPS3R Sinduadi (Mlati)', 'Mitra Kompos & Maggot', 'Sleman', -7.7524, 110.3652, 82, 1800, 1476, false, 'pengelola', 1, 'Hampir Penuh'),
  ('TPS3R Minomartani (Ngaglik)', 'Bank Sampah', 'Sleman', -7.7438, 110.4052, 45, 1600, 720, false, 'pengelola', 0, 'Tersedia'),
  ('TPST Modalan (Banguntapan)', 'Mitra Kompos & Maggot', 'Bantul', -7.8124, 110.4071, 64, 3500, 2240, false, 'pengelola', 0, 'Tersedia'),
  ('TPS3R Panggungharjo (Sewon)', 'Mitra Kompos & Maggot', 'Bantul', -7.8435, 110.369, 58, 2200, 1276, false, 'pengelola', 0, 'Tersedia'),
  ('Bank Sampah Induk Bantul', 'Bank Sampah', 'Bantul', -7.8878, 110.3394, 62, 1500, 930, false, 'pengelola', 0, 'Tersedia'),
  ('TPA Banyuroto (Nanggulan)', 'Mitra Kompos & Maggot', 'Kulon Progo', -7.7689, 110.1931, 81, 5000, 4050, false, 'official', 0, 'Hampir Penuh'),
  ('Bank Sampah Unit Wates', 'Bank Sampah', 'Kulon Progo', -7.8576, 110.1604, 42, 1000, 420, false, 'pengelola', 0, 'Tersedia'),
  ('TPA Wukirsari (Baleharjo)', 'Mitra Kompos & Maggot', 'Gunungkidul', -7.9776, 110.6122, 72, 4500, 3240, false, 'official', 0, 'Tersedia'),
  ('Bank Sampah Induk Wonosari', 'Bank Sampah', 'Gunungkidul', -7.9665, 110.6025, 45, 1200, 540, false, 'pengelola', 0, 'Tersedia')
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
