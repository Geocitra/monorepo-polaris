-- Backfill weekly_quota_period pada transaksi refund WEB_STUDIO yang sebelumnya NULL
-- agar penghitungan weeklyUsed di QuotaWalletService akurat mengurangi jatah mingguan saat job worker gagal.
UPDATE tenant_quota_transactions
SET weekly_quota_period = to_char(created_at AT TIME ZONE 'Asia/Jakarta', 'IYYY-"W"IW')
WHERE weekly_quota_period IS NULL
  AND channel = 'WEB_STUDIO'
  AND transaction_type IN ('REFUND_CANCELLED', 'REFUND_REJECTED');
