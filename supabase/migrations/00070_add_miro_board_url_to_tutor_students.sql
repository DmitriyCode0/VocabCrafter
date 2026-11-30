alter table public.tutor_students
  add column if not exists miro_board_url text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'tutor_students_miro_board_url_http_check'
  ) then
    alter table public.tutor_students
      add constraint tutor_students_miro_board_url_http_check
      check (
        miro_board_url is null
        or miro_board_url ~* '^https?://'
      );
  end if;
end $$;
