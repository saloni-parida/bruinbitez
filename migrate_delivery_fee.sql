-- Run once for an existing database. New databases get this column from schema.sql.
USE userDB;

ALTER TABLE delivery_groups
  ADD COLUMN delivery_fee DECIMAL(6,2) NULL DEFAULT NULL;
