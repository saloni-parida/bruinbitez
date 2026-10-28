CREATE DATABASE IF NOT EXISTS userDB;

USE userDB;

CREATE TABLE users (
    id int AUTO_INCREMENT PRIMARY KEY,
    full_name varchar(255) NOT NULL,
    email varchar(255) UNIQUE NOT NULL,
    password varchar(255) NOT NULL
);