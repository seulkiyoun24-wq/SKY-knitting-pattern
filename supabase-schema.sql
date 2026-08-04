-- 뜨개 도안 트래커 - Supabase 스키마
-- Supabase 대시보드 > SQL Editor 에서 이 스크립트를 그대로 실행하세요.

create extension if not exists pgcrypto;

-- 1. patterns 테이블
create table if not exists public.patterns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  pdf_path text,
  pdf_original_name text,
  status text not null default 'registered' check (status in ('registered','in_progress','done')),
  total_rows integer,
  current_row integer not null default 0,
  direction text not null default 'bottom' check (direction in ('bottom','top')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- updated_at 자동 갱신
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_patterns_updated_at on public.patterns;
create trigger trg_patterns_updated_at
before update on public.patterns
for each row execute procedure public.set_updated_at();

-- 2. RLS: 본인 데이터만 접근 가능
alter table public.patterns enable row level security;

drop policy if exists "본인 도안 조회" on public.patterns;
create policy "본인 도안 조회" on public.patterns
  for select using (auth.uid() = user_id);

drop policy if exists "본인 도안 추가" on public.patterns;
create policy "본인 도안 추가" on public.patterns
  for insert with check (auth.uid() = user_id);

drop policy if exists "본인 도안 수정" on public.patterns;
create policy "본인 도안 수정" on public.patterns
  for update using (auth.uid() = user_id);

drop policy if exists "본인 도안 삭제" on public.patterns;
create policy "본인 도안 삭제" on public.patterns
  for delete using (auth.uid() = user_id);

-- 3. Storage 버킷 (비공개)
insert into storage.buckets (id, name, public)
values ('pattern-pdfs', 'pattern-pdfs', false)
on conflict (id) do nothing;

-- 4. Storage 정책: user_id 폴더 하위 파일만 본인이 업로드/조회/삭제
drop policy if exists "본인 PDF 업로드" on storage.objects;
create policy "본인 PDF 업로드" on storage.objects
  for insert with check (
    bucket_id = 'pattern-pdfs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "본인 PDF 조회" on storage.objects;
create policy "본인 PDF 조회" on storage.objects
  for select using (
    bucket_id = 'pattern-pdfs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "본인 PDF 삭제" on storage.objects;
create policy "본인 PDF 삭제" on storage.objects
  for delete using (
    bucket_id = 'pattern-pdfs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
