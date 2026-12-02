-- =====================================================================
-- 10. 取消「待修」
--   店裡不用待修，工單一新增就是「已完成」。
--   畫面上的待修分頁、狀態選單都拿掉了；這裡把資料庫的預設值也改成已完成。
--   （check 條件沒有改，舊資料不受影響）
-- 可以重複執行。
-- =====================================================================

alter table public.service_records alter column status set default '已完成';

-- 檢查：應該看到 '已完成'::text
select column_default from information_schema.columns
where table_schema = 'public' and table_name = 'service_records' and column_name = 'status';
