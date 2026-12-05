# BruinBitez

We've all come back from a long day of classes, studying, and club meetings craving some boba from Sharetea. But after checking DoorDash and seeing how much delivery fees, service fees, and tips add to the total, that craving suddenly doesn't seem worth it. And after an exhausting day, making the 30-minute walk to Westwood isn't very appealing either.

Our project aims to solve this problem by making food delivery more affordable, convenient, and social for UCLA students. We're building a web app that allows students to find others nearby who want to order from the same restaurant and coordinate group deliveries. Students can choose a restaurant, drop-off location, date, and time, then join a group that fits their plans. Each group can have up to six members, with its own chat where students can coordinate their shared delivery. By combining orders, students can split delivery fees, leave more tips for delivery drivers, save money, and reduce the environmental impact of multiple delivery trips, making food delivery a more practical option for everyone.

What makes our project especially interesting is that it goes beyond just saving money. It creates opportunities for students to meet others in their dorms, apartments, and surrounding communities while sharing something as simple as a food order. Whether students connect with new people or save money by ordering with friends, our app makes it easier to bring people together over a shared craving. Ultimately, we want to turn a common inconvenience into an opportunity to build a more connected and environmentally conscious UCLA community.

## Features

- **Accounts:** sign up with a UCLA email (`@ucla.edu` or `@g.ucla.edu`) and log in. Passwords are hashed with bcrypt and the app uses JWTs that expire after 2 hours.
- **Delivery groups:** create a group with a restaurant, pickup location, date and time. Other students can join until it hits 6 members, and you can leave a group before the order time. Past, completed and empty groups are hidden.
- **Search:** search upcoming groups by restaurant or location. The search runs on the server, so you always get the latest groups.
- **Group chat:** every group has its own chat. New messages show up live for everyone in the group without refreshing (Socket.io), and only members can read or send messages.
- **Completing an order:** once the food arrives, each member marks the order as complete. The group creator enters the delivery fee. When everyone has marked it, the group closes and its chat messages are deleted.
- **My Impact:** shows how many shared orders you've completed and roughly how much you saved by splitting the delivery fee.
- **Reporting and moderation:** members can report someone from the group chat. If 2 different people report the same user, that account goes under review and can't use the app. An admin dashboard lets an admin approve a report (which blocks the user right away and kicks them out of any open chats) or decline it.

## Tech stack

- **Frontend:** React + Vite
- **Backend:** Node.js + Express, Socket.io for the live chat
- **Database:** MySQL
- **Auth:** bcrypt + JSON Web Tokens
- **Testing:** Playwright

## Running the app locally

### Prerequisites

- Node.js 20.6 or newer
- MySQL 8.4 or newer
- Git

### 1. Clone the repo

```bash
git clone https://github.com/saloni-parida/bruinbitez.git
cd bruinbitez
```

### 2. Install and start MySQL

On macOS with Homebrew:

```bash
brew install mysql@8.4
brew services start mysql@8.4
```

If `mysql` isn't found after installing, add it to your PATH:

```bash
export PATH="$(brew --prefix mysql@8.4)/bin:$PATH"
```

On Linux, install MySQL Server with your package manager (for example `sudo apt install mysql-server`) and start it with `sudo systemctl start mysql`. On Windows, use the MySQL Installer from mysql.com.

The backend connects as `root` with **no password** on `127.0.0.1` (see `db/db.js`). A fresh Homebrew install works like this by default. If your MySQL root user has a password, update `db/db.js` to match.

### 3. Create the database

```bash
mysql -u root < db/schema.sql
```

This creates the `userDB` database and all the tables.

**Already have an older copy of the database?** `schema.sql` won't add new columns to existing tables. Either drop the database and run `schema.sql` again, or run the migrations for any columns you're missing:

```bash
mysql -u root < db/migrate_reports.sql
mysql -u root < db/migrate_complete_order.sql
mysql -u root < db/migrate_delivery_fee.sql
```

### 4. Set up the `.env` file

The backend needs a secret key to sign login tokens:

```bash
cp .env.example .env
```

Then open `.env` and set `JWT_SECRET` to any long random string.

### 5. Start the backend

From the repo root:

```bash
npm ci
npm start
```

The API runs at http://localhost:3000.

### 6. Start the frontend

In a second terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173 in your browser. Vite forwards API and chat requests to the backend on port 3000, so keep both terminals running.

### 7. (Optional) Admin account

1. Sign up in the app as `admin@ucla.edu` with any password that meets the requirements.
2. Run:

   ```bash
   mysql -u root < db/seed_admin.sql
   ```

3. Log out and back in. You'll see the admin dashboard instead of the normal home page.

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
delivery groups.

The tests (in `tests/e2e/groups.spec.mjs`):

1. **Create and search for a group:** a student creates a group, reloads the page and finds it in the list. Searching for something random shows "No matching groups found", and searching for the restaurant brings the group back.
2. **Empty group disappears:** student A creates a group while student B has the group list open in another browser. When A leaves and the group is empty, it disappears from the list. B's join attempt from the outdated list fails with "This group is no longer available", and after a reload the group doesn't show up in search.
3. **Live chat:** student A creates a group and opens its chat. Student B joins and sends a message, and the message shows up on A's screen without A refreshing.

## Project structure

```
server.js            Express app: auth middleware, signup/login, mounts routes
routes/              API routes (groups, join/leave, chat, reports, admin, savings, completing orders)
middleware/          requireMember (group members only) and requireAdmin
services/            reportStatus.js: decides when a reported user goes under review
socket/              Socket.io setup for the live chat
db/                  schema, migrations, seed files, MySQL connection pool
frontend/src/        React components
tests/e2e/           Playwright tests + script that spins up a throwaway MySQL
docs/                Architecture diagrams used in this README
```

## Architecture

### ER diagram (data view)

![ER diagram](docs/er-diagram.png)

This shows how our MySQL database (`db/schema.sql`) is structured: rectangles are entities (tables), ovals are attributes, diamonds are relationships, and the 1/N/M labels are cardinalities. Primary keys are underlined.

- A **User** can create many **DeliveryGroups**, and each group has exactly one creator.
- **joins** is the N–M relationship between users and groups. It's the `group_members` table, and it stores when each member joined and when they marked the order complete.
- Each **Message** is sent by one user in one group.
- A **Report** links the user who filed it, the user it's about, the group it was made in, and optionally the message being reported.

### Component diagram (run-time view)

![Component diagram](docs/component-diagram.png)

This shows the processes that run when the app is running locally and how they talk to each other. Boxes are components, a ball is an interface a component provides, and a socket (half circle) is an interface a component requires. The operations each interface offers are listed under it. The blue label on each line (like «HTTP») is the protocol that connection uses.

- **Browser Client:** the React app. It gets its HTML, JS and CSS from the Vite dev server.
- **Vite Dev Server:** serves the frontend on port 5173 and forwards `/api`, `/signup`, `/login` and `/socket.io` requests to the backend on port 3000 (the dashed arrow).
- **BruinBitez Server:** our Node.js/Express backend. It provides REST APIs for accounts, groups, chat, reports, savings and the admin dashboard, plus a Socket.io connection that pushes new chat messages and account restrictions to the browser in real time.
- **MySQL Server:** stores everything in the `userDB` database. The server queries the same 5 tables shown in the ER diagram above.

### Sequence diagram (behaviour view)

![Sequence diagram](docs/sequence-diagram.png)

This shows what happens, in order, when one group member sends a chat message while another member has the chat open. Each box at the top is a running component from the component diagram, and time goes down the page. Solid arrows with a filled head are calls where the sender waits for an answer. Solid arrows with an open head are Socket.io pushes where the sender doesn't wait. Dashed arrows are replies. The tall thin bars show when a component is busy handling a call.

- Both members opening the chat makes their sockets join the group's room, which is how they get new messages later.
- When Alice sends a message, the server checks she's an active member. Then it locks the group row so the group can't be completed while the message is being saved.
- The `alt` box shows the two outcomes. If the order was already completed, the chat is closed and she gets a 410. Otherwise the message is saved and committed, pushed to everyone in the room, and returned to Alice with a 201.
- The Vite dev server isn't shown because it only forwards these requests to the backend during development.

## Design decisions

**MySQL instead of MongoDB.** Our data is very relational: users belong to groups, groups have members and messages, and reports point at users, groups and messages. Foreign keys and joins are made for this, so things like member counts or a user's savings are one query. We also use transactions with row locks (`SELECT ... FOR UPDATE`) so two people can't grab the last spot in a group at the same time, which is harder to get right in MongoDB.

**JWTs instead of server-side sessions.** The same token works for API requests and the Socket.io handshake, and the server doesn't have to store sessions. JWTs can't be revoked before they expire, so the server also checks the user's status on every request. That way a blocked or under-review user is cut off right away.

**Socket.io instead of polling for chat.** Polling would either feel laggy or send a lot of pointless requests. Socket.io shows messages instantly and also lets us disconnect a user as soon as an admin blocks them. Messages are still saved through a REST endpoint, so the chat history loads even if the socket drops.

**Server-side search instead of filtering on the client.** Downloading every group and filtering in the browser gets slower as groups pile up, and the list can go stale. Searching in SQL always reflects the current state and only sends back matching groups.

**Deleting chat messages when an order is complete.** Once everyone has their food, the chat isn't needed, and deleting it keeps students' conversations from sitting in the database forever. Reports keep their own notes, so moderation still works afterward.

**Two reports before an account goes under review.** With one report, a single person could lock someone out of spite. Requiring 2 different reporters, plus a final decision by an admin, is harder to abuse but still quick to act on real problems.

**Vite proxy in development.** The frontend calls relative paths like `/api/groups` and Vite forwards them to Express. This avoids CORS issues and keeps the backend URL out of the frontend code.

## Team

| Name | GitHub |
|---|---|
| Saloni Parida | saloni-parida |
| Neha Adapala | neha-adapala |
| Nikolaos Chalazonitis | nickchal1 |
| Michelle Jayaraj | michellejayaraj |
| Duru İbişağaoğlu | Duru12 |

<!-- // [GenAI Use] Prompt:
Write the "Running the app locally" and "Automated end-to-end tests" sections of the README for my BruinBitez repo (Express + mysql2 backend, React + Vite frontend).
- Prerequisites: Node 20.6+, MySQL 8.4+, Git
- Clone from https://github.com/saloni-parida/bruinbitez
- Installing and starting MySQL with Homebrew, with a PATH fix if mysql isn't found; one line each for Linux and Windows
- Backend connects as root with no password (db/db.js); say to edit that file if their root user has a password
- Create the DB with db/schema.sql; if they have an old DB, either drop it or run the 3 migrate_*.sql files
- Copy .env.example to .env and set JWT_SECRET
- Backend: npm ci and npm start, runs on port 3000
- Frontend: cd frontend, npm ci and npm run dev, runs on 5173; Vite proxies to 3000, so keep both terminals running
- Optional admin: sign up as admin@ucla.edu, run db/seed_admin.sql, log back in
- E2E tests: install deps for both, then npx playwright install chromium, then npm run test:e2e; it uses a temporary DB and ports 3301/4173, which need to be free -->

<!-- // [GenAI Use] LLM Response Start -->
<!-- ## Running the app locally

### Prerequisites

- Node.js 20.6 or newer
- MySQL 8.4 or newer
- Git

### 1. Clone the repo

```bash
git clone https://github.com/saloni-parida/bruinbitez.git
cd bruinbitez
```

### 2. Install and start MySQL

On macOS with Homebrew:

```bash
brew install mysql@8.4
brew services start mysql@8.4
```

If `mysql` isn't found after installing, add it to your PATH:

```bash
export PATH="$(brew --prefix mysql@8.4)/bin:$PATH"
```

On Linux, install MySQL Server with your package manager (for example `sudo apt install mysql-server`) and start it with `sudo systemctl start mysql`. On Windows, use the MySQL Installer from mysql.com.

The backend connects as `root` with **no password** on `127.0.0.1` (see `db/db.js`). A fresh Homebrew install works like this by default. If your MySQL root user has a password, update `db/db.js` to match.

### 3. Create the database

```bash
mysql -u root < db/schema.sql
```

This creates the `userDB` database and all the tables.

**Already have an older copy of the database?** `schema.sql` won't add new columns to existing tables. Either drop the database and run `schema.sql` again, or run the migrations for any columns you're missing:

```bash
mysql -u root < db/migrate_reports.sql
mysql -u root < db/migrate_complete_order.sql
mysql -u root < db/migrate_delivery_fee.sql
```

### 4. Set up the `.env` file

The backend needs a secret key to sign login tokens:

```bash
cp .env.example .env
```

Then open `.env` and set `JWT_SECRET` to any long random string.

### 5. Start the backend

From the repo root:

```bash
npm ci
npm start
```

The API runs at http://localhost:3000.

### 6. Start the frontend

In a second terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173 in your browser. Vite forwards API and chat requests to the backend on port 3000, so keep both terminals running.

### 7. (Optional) Admin account

1. Sign up in the app as `admin@ucla.edu` with any password that meets the requirements.
2. Run:

   ```bash
   mysql -u root < db/seed_admin.sql
   ```

3. Log out and back in. You'll see the admin dashboard instead of the normal home page.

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
delivery groups. -->
<!-- // [GenAI Use] LLM Response End -->
<!-- // [GenAI Use] Reflection: 
I checked the generated setup and test sections against our repo (file paths, ports, npm scripts, the .env setup and the migrations) and kept them because they were accurate. The rest of the README I wrote myself: the project motivation, the features, the tech stack, what each Playwright test covers, the project structure, and the architecture section with the ER, component and sequence diagrams, plus our design decisions and the team table. Writing it taught me that a README is the onboarding guide for someone who has never seen the code, so it needs to explain why the project is built this way, not just how to run it. Describing the system as three views (data, run-time and behavior) made me explain how the browser, Vite, Express, Socket.IO and MySQL connect. Explaining each diagram's notation made the diagrams readable without me there. Documenting the design decisions made me state the trade-offs we had only discussed informally, like JWTs needing a status check, or hiding versus deleting groups. -->

<!-- // [GenAI Use] Prompt:
Convert my attached hand-drawn ER diagram into a draw.io diagram, then export it as a PNG. Stick exactly to what I drew: same entities, attributes, relationships, cardinalities, underlined primary keys, and the same overall layout. Don't add, remove, or rename anything. Just make it clean and neat.
Input: docs/hand-drawn-diagrams.pdf (page 2)
// [GenAI Use] LLM Response Start
Output: docs/er-diagram.png
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection:
I drew the ER diagram by hand, so the design decisions were ours: the entities, attributes, primary keys, relationships and cardinalities, all based on our schema.sql. I then gave my finished drawing to GenAI as input, asked it to recreate the diagram in draw.io and export it as a PNG, and told it to stick exactly to what I drew. I checked the output against my drawing and the schema to make sure nothing was added, removed or renamed. AI saved time on layout and neatness, but the modeling was our work, and I still had to verify that it didn't change the diagram on its own.
// [GenAI Use] Prompt:
Convert my attached hand-drawn UML component diagram into draw.io, then export it as a PNG. Keep my components, interfaces, layout, and ball-and-socket directions exactly as drawn. Only make these changes:
1. Add protocol stereotypes on the connectors: «HTTP» on Frontend files and on all six APIs, «WebSocket» on Chat Socket (Socket.io), and «SQL» on the MySQL connector.
2. Under each interface, add these operations in monospace:
   - Auth API: POST /signup · POST /login · GET /api/me
   - Groups API: GET /api/groups?q= · GET /api/groups/mine · POST /api/groups · POST /api/groups/:id/join · DELETE /api/groups/:id/membership · POST /api/groups/:id/complete
   - Chat API: GET /api/groups/:id/messages · POST /api/groups/:id/messages
   - Reports API: POST /api/groups/:id/reports
   - Savings API: GET /api/me/summary
   - Admin API: GET /api/admin/groups · GET /api/admin/reports · POST /api/admin/reports/:id/approve · POST /api/admin/reports/:id/decline
   - Chat Socket: client -> server: join_group; server ->  client: new_message, account_restricted, join_error
3. Name the MySQL interface "userDB" and list under it: users, delivery_groups, group_members, messages, reports.
4. Add a key: component icon = running process; socket = required interface, ball = provided interface; «HTTP» = protocol the connector uses; dashed arrow = dependency (uses); monospace text = operations the interface offers.
Don't add, remove, or rename anything else.
Input: docs/hand-drawn-diagrams.pdf (page 3)
// [GenAI Use] LLM Response Start
Output: docs/component-diagram.png
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection:
I drew the component diagram by hand, so we made the architecture decisions. We chose the components (Vite dev server, React browser client, Node/Express + Socket.IO server, MySQL), split the server into seven interfaces, set which side provides and which requires each one, and added the dev-proxy dependency. I then gave my drawing to GenAI with exact instructions: recreate it in draw.io, add the protocol stereotypes, the operations I listed for each interface, the userDB tables and a key, and export it as a PNG. I gave it every label myself instead of letting it guess the routes, so the diagram reflects our actual API. I checked the output against my drawing and our routes to make sure nothing was added, removed or renamed. AI handled the layout and neatness, but I provided the content and structure.
// [GenAI Use] Prompt:
Convert my attached hand-drawn UML sequence diagram into draw.io, then export it as a PNG. Stick exactly to what I drew. Use filled arrowheads for synchronous calls (HTTP and SQL), open arrowheads for asynchronous Socket.IO messages, and dashed arrows for replies. Add a key explaining these arrow types, the activation bar and the alt fragment. Don't add, remove, or rename anything else.
Input: docs/hand-drawn-diagrams.pdf (page 4)
// [GenAI Use] LLM Response Start
Output: docs/sequence-diagram.png
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection:
I drew the sequence diagram by hand, so the design decisions were ours: the lifelines, the order of messages, the SQL calls, the transaction with its alt/else branches, and the Socket.IO broadcast, all based on our actual chat code. I then gave my finished drawing to GenAI as input, asked it to recreate the diagram in draw.io with a key, export it as a PNG, and stick exactly to what I drew. I checked the output against my drawing and our code to make sure it didn't add, remove, rename, or reorder anything. AI saved time on layout and neatness, but the modeling was our work, and I still had to verify that it didn't change the diagram on its own.

Note: All the input and output images are in docs.  -->
<!-- // [GenAI Use] Prompt: "Change Nico's name to Nikolaos in the README team table, then commit and push it." -->
<!-- // [GenAI Use] LLM Response Start
- | Nico Chalazonitis | nickchal1 |
+ | Nikolaos Chalazonitis | nickchal1 |
Committed as 290d54a "Fix teammate name in README" and pushed to main.
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: I asked Claude to correct my teammate's name in the README team table from "Nico" to his full name "Nikolaos", then commit and push it. I checked the change to confirm that only that one name changed and the GitHub username stayed the same, and confirmed the commit was on main. -->
