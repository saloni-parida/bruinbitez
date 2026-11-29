CREATE DATABASE IF NOT EXISTS userDB;

USE userDB;

CREATE TABLE IF NOT EXISTS users (
    user_id int AUTO_INCREMENT PRIMARY KEY,
    full_name varchar(255) NOT NULL,
    email varchar(255) UNIQUE NOT NULL,
    password varchar(255) NOT NULL,
    role   ENUM('user','admin') NOT NULL DEFAULT 'user',
    status ENUM('active','under_review','blocked') NOT NULL DEFAULT 'active'  
);

CREATE TABLE IF NOT EXISTS delivery_groups (
  delivery_id INT AUTO_INCREMENT PRIMARY KEY,
  creator_id INT NOT NULL,
  restaurant VARCHAR(255) NOT NULL,
  location VARCHAR(255) NOT NULL,
  delivery_date DATE NOT NULL,
  delivery_time TIME NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP NULL DEFAULT NULL,
  FOREIGN KEY (creator_id) REFERENCES users(user_id),
  delivery_fee DECIMAL(6,2) NULL DEFAULT NULL,
);

CREATE TABLE IF NOT EXISTS group_members (
  delivery_id INT NOT NULL,
  user_id INT NOT NULL,
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (delivery_id, user_id),
  FOREIGN KEY (delivery_id) REFERENCES delivery_groups(delivery_id),
  FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE TABLE IF NOT EXISTS messages (
  message_id INT AUTO_INCREMENT PRIMARY KEY,
  delivery_id INT NOT NULL,
  user_id INT NOT NULL,
  content VARCHAR(1000) NOT NULL,
  sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (delivery_id) REFERENCES delivery_groups(delivery_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  INDEX idx_messages_group_time (delivery_id, sent_at)
);

CREATE TABLE IF NOT EXISTS reports (
  report_id        INT AUTO_INCREMENT PRIMARY KEY,
  reporter_id      INT NOT NULL,
  reported_user_id INT NOT NULL,
  delivery_id      INT NOT NULL,
  message_id       INT NULL,
  notes            VARCHAR(1000) NULL,
  status           ENUM('pending','approved','declined') NOT NULL DEFAULT 'pending',
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  reviewed_at      TIMESTAMP NULL,
  FOREIGN KEY (reporter_id)      REFERENCES users(user_id),
  FOREIGN KEY (reported_user_id) REFERENCES users(user_id),
  FOREIGN KEY (delivery_id)      REFERENCES delivery_groups(delivery_id) ON DELETE CASCADE,
  FOREIGN KEY (message_id)       REFERENCES messages(message_id) ON DELETE SET NULL,
  INDEX idx_reports_user_status (reported_user_id, status)
);