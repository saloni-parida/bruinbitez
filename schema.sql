CREATE DATABASE IF NOT EXISTS userDB;

USE userDB;

CREATE TABLE IF NOT EXISTS users (
    id int AUTO_INCREMENT PRIMARY KEY,
    full_name varchar(255) NOT NULL,
    email varchar(255) UNIQUE NOT NULL,
    password varchar(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS delivery_groups (
    id int AUTO_INCREMENT PRIMARY KEY,
    restaurant varchar(255) NOT NULL,
    location varchar(255) NOT NULL,
    delivery_time datetime NOT NULL,
    creator_id int NOT NULL,
    created_at timestamp DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (creator_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS group_members (
    group_id int NOT NULL,
    user_id int NOT NULL,
    joined_at timestamp DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (group_id, user_id),
    FOREIGN KEY (group_id) REFERENCES delivery_groups(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id)
);