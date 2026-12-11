-- =====================================================================
-- 12. 庫存「數量先不管」開關
--   還沒有人力盤點時，零件只記品名和售價就好：
--   開工單選零件照樣自動帶入售價，但不會跳「只剩 0 個」、不顯示剩幾個、
--   也不提醒要叫貨。背後照樣記下每張工單用了什麼，之後關掉開關、盤點一次就能接著用。
-- 可以重複執行。
-- =====================================================================

create table if not exists public.inventory_settings (
  id           int primary key default 1 check (id = 1),   -- 只會有一列
  ignore_stock boolean not null default false               -- true = 數量先不管
);
insert into public.inventory_settings (id) values (1) on conflict (id) do nothing;

alter table public.inventory_settings enable row level security;
drop policy if exists "staff only" on public.inventory_settings;
create policy "staff only" on public.inventory_settings for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
grant select, insert, update on public.inventory_settings to authenticated;

-- 檢查：應該看到一列，ignore_stock = false
select * from public.inventory_settings;
