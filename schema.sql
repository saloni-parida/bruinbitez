CREATE DATABASE IF NOT EXISTS userDB;

USE userDB;

CREATE TABLE Users (
    UserID int AUTO_INCREMENT PRIMARY KEY,
    fullName varchar(255) NOT NULL,
    email varchar(255) UNIQUE NOT NULL,
    password varchar(255) NOT NULL
);