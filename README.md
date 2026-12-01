# BruinBitez

We've all come back from a long day of classes, studying, and club meetings craving some boba from Sharetea. But after checking DoorDash and seeing how much delivery fees, service fees, and tips add to the total, that craving suddenly doesn't seem worth it. And after an exhausting day, making the 30-minute walk to Westwood isn't very appealing either.

Our project aims to solve this problem by making food delivery more affordable, convenient, and social for UCLA students. We're building a web app that allows students to find others nearby who want to order from the same restaurant and coordinate group deliveries. Students can choose a restaurant, drop-off location, date, and time, then join a group that fits their plans. Each group can have up to six members, with its own chat where students can coordinate their shared delivery. By combining orders, students can split delivery fees, leave more tips for delivery drivers, save money, and reduce the environmental impact of multiple delivery trips, making food delivery a more practical option for everyone.

What makes our project especially interesting is that it goes beyond just saving money. It creates opportunities for students to meet others in their dorms, apartments, and surrounding communities while sharing something as simple as a food order. Whether students connect with new people or save money by ordering with friends, our app makes it easier to bring people together over a shared craving. By combining orders, we also hope to reduce the environmental impact of multiple separate delivery trips. Ultimately, we want to turn a common inconvenience into an opportunity to build a more connected and environmentally conscious UCLA community.

# Setup

Clone repo

## Install backend
```bash
npm ci
```

## Install + start MySQL
```bash
brew install mysql@8.4
brew services start mysql@8.4
```

### also ur MySql creds should match with those in server.js
### need to create .env tmr

## Create database
```bash
mysql -u root -p < db/schema.sql
```

## Start backend
```bash
npm start
```

## Start frontend (separate terminal)
```bash
cd frontend
npm ci
npm run dev
```
## Admin account 
each person has to:
1. Sign up in the app as **admin@ucla.edu**, with any password
2. Run:  `mysql -u root < db/seed_admin.sql`
3. Log out and back in. Logging in again shows the admin dashboard

## Automated end-to-end tests

Install Node.js and MySQL Server 8.4 or later. On macOS with Homebrew, after
`brew install mysql@8.4`, run
`export PATH="$(brew --prefix mysql@8.4)/bin:$PATH"` so the MySQL tools are
available. You do not need to start your regular MySQL service.

From the repository root, install dependencies and the Chromium browser once:

```bash
npm ci
npm --prefix frontend ci
npx playwright install chromium
```

Run the tests with:

```bash
npm run test:e2e
```

The command initializes a temporary MySQL database from `db/schema.sql`, runs
the Express API on port 3301 and the Vite frontend on port 4173, and cleans up
afterward. Keep those two ports free. The tests create their own accounts and
delivery groups. They cover creating and searching for a group, hiding an
empty group and rejecting a join from a stale tab, and receiving a live chat
message in a second browser session.
