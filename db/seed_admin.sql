USE userDB;

-- Sign up as admin@ucla.edu in the app first, with your own password, then run this file.
UPDATE users SET role = 'admin' WHERE email = 'admin@ucla.edu';