alter table public.protocol_compounds
  add column if not exists slot text not null default 'morning';

alter table public.protocol_compounds
  add column if not exists dose_times jsonb default null;

alter table public.protocol_compounds
  add column if not exists days jsonb default null;

alter table public.dose_logs
  add column if not exists logged_date date;

update public.dose_logs
  set logged_date = (logged_at AT TIME ZONE 'UTC')::date
  where logged_date is null;

create or replace function public.set_logged_date()
returns trigger language plpgsql as $$
begin
  new.logged_date := (new.logged_at AT TIME ZONE 'UTC')::date;
  return new;
end;
$$;

create or replace trigger trg_set_logged_date
  before insert on public.dose_logs
  for each row execute function public.set_logged_date();

alter table public.dose_logs
  add column if not exists scheduled_slot text default null;

create index if not exists idx_dose_logs_user_date
  on public.dose_logs (user_id, logged_date);

create index if not exists idx_dose_logs_compound_date_slot
  on public.dose_logs (protocol_compound_id, logged_date, scheduled_slot);
