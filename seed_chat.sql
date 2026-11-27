USE userDB;

-- Seed test user login
UPDATE users
SET password = '$2b$10$xo0sQIKMMtEb9g2nP/wGUeyUVHMTna0LfoVWpKUEtiueQvNcp/Zxu'
WHERE user_id BETWEEN 101 AND 106;

-- Remove old test chat group so file can be re-run
DELETE FROM group_members WHERE delivery_id = 50;
DELETE FROM delivery_groups WHERE delivery_id = 50;   -- its messages are deleted automatically (ON DELETE CASCADE)

-- creating a fake chat group
INSERT INTO delivery_groups (delivery_id, restaurant, location, delivery_date, delivery_time, creator_id)
VALUES (50, 'Chick-fil-A', 'De Neve Plaza', DATE(NOW() + INTERVAL 7 DAY), '18:00:00', 101);

INSERT INTO group_members (delivery_id, user_id) VALUES
(50, 101), (50, 102), (50, 103), (50, 104);

-- Messages, spaced a few minutes apart so they show in order
INSERT INTO messages (delivery_id, user_id, content, sent_at) VALUES
(50, 101, 'Hey everyone! Is it good if I order around 5:45?',              NOW() - INTERVAL 30 MINUTE),
(50, 103, 'Ok sg, can I get the nuggets meal??',            NOW() - INTERVAL 28 MINUTE),
(50, 102, 'Some people are so picky, just hurry up',                          NOW() - INTERVAL 25 MINUTE),
(50, 104, 'Can we meet at De Neve Plaza?',                   NOW() - INTERVAL 22 MINUTE),
(50, 102, 'By the way I am NOT paying the tip', NOW() - INTERVAL 20 MINUTE),
(50, 101, 'Please be respectful, we all split it evenly',     NOW() - INTERVAL 15 MINUTE),
(50, 102, 'Shut up!! Literally no one cares - just you.',                        NOW() - INTERVAL 10 MINUTE);

UPDATE users SET role = 'admin' WHERE user_id = 105;