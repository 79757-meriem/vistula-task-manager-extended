-- Vistula Task Manager Extended (student ID 79757)

-- 1. Tables
create table public.categories (
  id bigint generated always as identity primary key,
  name text not null
);

-- One category has many tasks: tasks.category_id points to categories.id
create table public.tasks (
  id bigint generated always as identity primary key,
  title text not null,
  description text,
  completed boolean not null default false,
  category_id bigint not null references public.categories(id)
);

-- 2. Let the public (anon) role reach the tables through the REST API
grant usage on schema public to anon;
grant select, insert on public.categories to anon;
grant select, insert, update, delete on public.tasks to anon;

-- 3. Row Level Security: which rows the anon role may use
alter table public.categories enable row level security;
alter table public.tasks enable row level security;

create policy "read categories" on public.categories for select to anon using (true);
create policy "add categories" on public.categories for insert to anon with check (true);

create policy "read tasks" on public.tasks for select to anon using (true);
create policy "add tasks" on public.tasks for insert to anon with check (true);
create policy "edit tasks" on public.tasks for update to anon using (true) with check (true);
create policy "delete tasks" on public.tasks for delete to anon using (true);

-- 4. Starting categories
insert into public.categories (name) values ('University'), ('Work'), ('Personal');
