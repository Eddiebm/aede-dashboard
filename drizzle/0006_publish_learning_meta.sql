-- Add learning provenance for publish_log + approval_queue (MySQL / TiDB).
ALTER TABLE `publish_log` ADD COLUMN `learningMeta` json NULL;
ALTER TABLE `approval_queue` ADD COLUMN `learningMeta` json NULL;
