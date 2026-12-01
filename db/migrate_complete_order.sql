-- Run once for an existing database. New databases get these columns from schema.sql.
USE userDB;

ALTER TABLE delivery_groups
  ADD COLUMN completed_at TIMESTAMP NULL DEFAULT NULL;

ALTER TABLE group_members
  ADD COLUMN completed_at TIMESTAMP NULL DEFAULT NULL;
