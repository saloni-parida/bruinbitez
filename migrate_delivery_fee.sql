-- Run once for an existing database. New databases get this column from schema.sql.
USE userDB;

ALTER TABLE group_members
  ADD COLUMN delivery_fee DECIMAL(6,2) NULL DEFAULT NULL;
