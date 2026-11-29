USE userDB;

ALTER TABLE users
  ADD COLUMN role   ENUM('user','admin') NOT NULL DEFAULT 'user',
  ADD COLUMN status ENUM('active','under_review','blocked') NOT NULL DEFAULT 'active';