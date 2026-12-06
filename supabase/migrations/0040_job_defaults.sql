-- Defaults for the New Job form, set in Settings.
--  default_service_id: the service a new job starts with (fills in its duration and price). Null = none.
--    The server action checks the service belongs to the same business before saving it.
--  default_start_time: the start time a new job starts with (was always 9:00 am).
alter table public.organizations
  add column default_service_id uuid references public.services (id) on delete set null,
  add column default_start_time time not null default '09:00';

grant update (default_service_id, default_start_time) on public.organizations to authenticated;
