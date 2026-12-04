-- 05/12 (Kir): "Xoá có 2 lựa chọn như bên fb" + "thêm lượt view như fb hay x" + bài trên trang cá nhân chỉ cho người đã đăng nhập.
-- ĐÃ ÁP DỤNG trực tiếp lên DB ngày 05/12 (query_database). KHÔNG đưa vào supabase/migrations hay drizzle/migrations — chạy lại sẽ lỗi "đã tồn tại".

-- 0) (04/12, ghi bù) bài trang cá nhân nhiều ảnh
alter table public.wall_posts add column if not exists image_urls text[];
-- (ràng buộc tối đa 10 ảnh: wall_posts_image_urls_max, đã tạo 04/12)

-- 1) Bài trang cá nhân: chỉ người ĐÃ ĐĂNG NHẬP đọc được (trước: cả khách chưa đăng nhập gọi API trực tiếp cũng đọc được) — siết, không nới
drop policy if exists wall_posts_select on public.wall_posts;
create policy wall_posts_select on public.wall_posts for select to authenticated
  using (not public.is_blocked(auth.uid(), user_id));

-- 2) Thu hồi tin nhắn (với mọi người): người gửi xoá nội dung, tin vẫn còn một dòng "đã thu hồi"
alter table public.messages add column if not exists recalled_at timestamptz;

-- 3) Xoá ở PHÍA MÌNH: một tin, hoặc cả cuộc trò chuyện (tin cũ hơn thời điểm xoá bị ẩn với mình; tin mới vẫn hiện)
create table if not exists public.message_hides (
  user_id uuid not null references auth.users(id) on delete cascade,
  message_id uuid not null references public.messages(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, message_id)
);
alter table public.message_hides enable row level security;
create policy message_hides_own_select on public.message_hides for select to authenticated using (user_id = auth.uid());
create policy message_hides_own_insert on public.message_hides for insert to authenticated with check (user_id = auth.uid());
create policy message_hides_own_delete on public.message_hides for delete to authenticated using (user_id = auth.uid());

create table if not exists public.conversation_clears (
  user_id uuid not null references auth.users(id) on delete cascade,
  partner_id uuid not null,
  cleared_at timestamptz not null default now(),
  primary key (user_id, partner_id)
);
alter table public.conversation_clears enable row level security;
create policy conversation_clears_own_select on public.conversation_clears for select to authenticated using (user_id = auth.uid());
create policy conversation_clears_own_insert on public.conversation_clears for insert to authenticated with check (user_id = auth.uid());
create policy conversation_clears_own_update on public.conversation_clears for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy conversation_clears_own_delete on public.conversation_clears for delete to authenticated using (user_id = auth.uid());

-- đọc tin nhắn: như cũ, TRỪ tin mình đã ẩn / tin cũ hơn lần mình xoá cuộc trò chuyện (siết, không nới)
drop policy if exists "messages read own" on public.messages;
create policy "messages read own" on public.messages for select using (
  has_role(auth.uid(), 'admin'::app_role)
  or (
    (auth.uid() = sender_id or auth.uid() = receiver_id)
    and not exists (select 1 from public.message_hides h where h.message_id = messages.id and h.user_id = auth.uid())
    and not exists (
      select 1 from public.conversation_clears c
      where c.user_id = auth.uid()
        and c.partner_id = case when messages.sender_id = auth.uid() then messages.receiver_id else messages.sender_id end
        and messages.created_at <= c.cleared_at
    )
  )
);

-- 4) Lượt xem bài trang cá nhân (đếm người xem khác nhau, không lưu ai xem cho người khác đọc — như FB / X chỉ hiện con số)
alter table public.wall_posts add column if not exists view_count integer not null default 0;
create table if not exists public.wall_post_views (
  post_id uuid not null references public.wall_posts(id) on delete cascade,
  viewer_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, viewer_id)
);
alter table public.wall_post_views enable row level security; -- không có policy: client không đọc / ghi trực tiếp, chỉ qua hàm dưới

create or replace function public.record_post_view(_post uuid)
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); author uuid;
begin
  if uid is null then return; end if;
  select user_id into author from wall_posts where id = _post;
  if author is null or author = uid or is_blocked(uid, author) then return; end if;
  insert into wall_post_views(post_id, viewer_id) values (_post, uid) on conflict do nothing;
  if found then update wall_posts set view_count = view_count + 1 where id = _post; end if;
end $$;
revoke all on function public.record_post_view(uuid) from public, anon;
grant execute on function public.record_post_view(uuid) to authenticated;

-- chủ bài không tự sửa được con số lượt xem
create or replace function public.guard_wall_view_count()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated', 'anon') then new.view_count := old.view_count; end if;
  return new;
end $$;
drop trigger if exists trg_guard_wall_view_count on public.wall_posts;
create trigger trg_guard_wall_view_count before update on public.wall_posts for each row execute function public.guard_wall_view_count();
