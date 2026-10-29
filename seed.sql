USE userDB;

-- Clear old test groups so this file can be run again --
DELETE FROM group_members;
DELETE FROM delivery_groups;

-- Test users (fake password hashes, since we won't log in as them) --
INSERT IGNORE INTO users (id, full_name, email, password) VALUES
(101, 'Test One',   'test1@ucla.edu', 'x'),
(102, 'Test Two',   'test2@ucla.edu', 'x'),
(103, 'Test Three', 'test3@ucla.edu', 'x'),
(104, 'Test Four',  'test4@ucla.edu', 'x'),
(105, 'Test Five',  'test5@ucla.edu', 'x'),
(106, 'Test Six',   'test6@ucla.edu', 'x');

-- Test groups, one for each case story 4 needs to handle --
INSERT INTO delivery_groups (id, restaurant, location, delivery_time, creator_id) VALUES
(1, 'Sharetea',      'De Neve Plaza', NOW() + INTERVAL 2 HOUR, 101),  -- upcoming, 2 members
(2, 'Chipotle',      'Hedrick Hall',  NOW() + INTERVAL 1 DAY,  102),  -- upcoming, FULL (6)
(3, 'In-N-Out',      'Sproul Hall',   NOW() - INTERVAL 1 DAY,  103),  -- PAST, should be hidden
(4, 'Panda Express', 'Rieber Hall',   NOW() + INTERVAL 30 MINUTE, 104); -- soonest, 1 member

-- Members (creators are always the first member) --
INSERT INTO group_members (group_id, user_id) VALUES
(1, 101), (1, 102),
(2, 102), (2, 101), (2, 103), (2, 104), (2, 105), (2, 106),
(3, 103),
(4, 104);