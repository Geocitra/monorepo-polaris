-- Fase 1: Align studio_ai_critic_logs tenant_id & publication_id to uuid with FK integrity
-- 1. Bersihkan nilai non-UUID atau orphan reference sebelum alter tipe & tambah constraint
UPDATE studio_ai_critic_logs
SET publication_id = NULL
WHERE publication_id IS NOT NULL
  AND (
    publication_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    OR NOT EXISTS (
      SELECT 1 FROM content_publications cp WHERE cp.id::text = studio_ai_critic_logs.publication_id
    )
  );

DELETE FROM studio_ai_critic_logs
WHERE tenant_id IS NOT NULL
  AND (
    tenant_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    OR NOT EXISTS (
      SELECT 1 FROM tenant_members tm WHERE tm.id::text = studio_ai_critic_logs.tenant_id
    )
  );

ALTER TABLE studio_ai_critic_logs
  ALTER COLUMN tenant_id TYPE uuid USING tenant_id::uuid,
  ALTER COLUMN publication_id TYPE uuid USING publication_id::uuid;

DO $$ BEGIN
  ALTER TABLE studio_ai_critic_logs
    ADD CONSTRAINT fk_studio_ai_critic_logs_tenant
    FOREIGN KEY (tenant_id) REFERENCES tenant_members(id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE studio_ai_critic_logs
    ADD CONSTRAINT fk_studio_ai_critic_logs_publication
    FOREIGN KEY (publication_id) REFERENCES content_publications(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
