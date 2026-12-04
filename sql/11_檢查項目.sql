-- =====================================================================
-- 11. 工單的「檢查項目」
--   技師可以勾「這次檢查過什麼」（傳動、空濾、輪胎…），沒有拆、沒有換，只是看過。
--   下次這台車進來，畫面會顯示每一項多久以前、在幾公里時檢查過，就知道要不要再拆。
-- 可以重複執行。
-- =====================================================================

alter table public.service_records add column if not exists checks text[];
comment on column public.service_records.checks is '這次檢查過的項目（例如 傳動檢查、空濾檢查），沒拆沒換只是看過';
create index if not exists service_records_checks_idx on public.service_records using gin (checks);

-- 檢查：應該看到 checks
select column_name, data_type from information_schema.columns
where table_schema = 'public' and table_name = 'service_records' and column_name = 'checks';
