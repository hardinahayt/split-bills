# Split Bills

Assessment ID: **INT-03**

Friends on a trip add what they paid for, and the app works out who owes whom.

Express 5 and PostgreSQL on the backend, React (Vite) on the frontend, all in JavaScript.

## Running it

You need Node.js 20.19+ or 22.12+ and PostgreSQL 13+. I built and tested it on macOS. The Windows commands are for Command Prompt.

### 1. Create the database

Windows:

```bat
createdb -U postgres split_bills
```

If Windows can't find `createdb`, add PostgreSQL's `bin` folder to your PATH (for example `C:\Program Files\PostgreSQL\17\bin`), or create a database called `split_bills` in pgAdmin.

macOS / Linux:

```bash
createdb split_bills
```

### 2. Backend

Windows:

```bat
cd backend
npm install
copy .env.example .env
```

macOS / Linux:

```bash
cd backend
npm install
cp .env.example .env
```

Open `.env` and set:

- `DATABASE_URL`: your PostgreSQL user and password. On Windows this is usually `postgresql://postgres:<password>@localhost:5432/split_bills`, with the password you chose when installing PostgreSQL. With Homebrew on macOS it is usually `postgresql://localhost:5432/split_bills`.
- `JWT_SECRET`: any long random text.

Then, on any system:

```bash
npm run db:setup
npm start
```

`db:setup` creates the tables and the demo users. The API runs on http://localhost:4000.

### 3. Frontend

In a second terminal, starting from the project folder (same on every system):

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

If the backend is not on port 4000, tell the frontend where it is:

- Windows: `set "API_URL=http://localhost:5000" && npm run dev`
- macOS / Linux: `API_URL=http://localhost:5000 npm run dev`

### Demo users

| Name  | Email             | Password |
| ----- | ----------------- | -------- |
| Amit  | amit@example.com  | demo1234 |
| Riya  | riya@example.com  | demo1234 |
| Karan | karan@example.com | demo1234 |

To see the 403 rule, create a group with only two of them and open its URL as the third.

### Tests

These are the same on every system. In `backend`:

```bash
npm test
```

This tests the split, balance and suggestion calculations. To test the real API as well, create a second database called `split_bills_test` (as in step 1), set `TEST_DATABASE_URL` in `.env`, and run:

```bash
npm run test:api
```

In `frontend`, `npm test` checks the conversion between rupees and paise.

## API

Every route except login needs an `Authorization: Bearer <token>` header. Amounts are integers in paise. Errors look like `{ "error": "message" }`.

| Route                          | Body                            | What it does                               |
| ------------------------------ | ------------------------------- | ------------------------------------------ |
| `POST /auth/login`             | `{ email, password }`           | Returns a token and the user               |
| `GET /users`                   |                                 | Users to pick from when creating a group   |
| `GET /groups`                  |                                 | Groups I belong to, with my balance in each |
| `POST /groups`                 | `{ name, memberIds }`           | Creates a group, I am added automatically  |
| `GET /groups/:id`              |                                 | Balances, expenses, payments, suggestions  |
| `POST /groups/:id/expenses`    | `{ description, amount, paidBy }` | Adds an expense, split equally           |
| `POST /groups/:id/settlements` | `{ from, to, amount }`          | Records a payment between two members      |

## Where things are

- `backend/src/lib/money.js`: splitting, balances and "who pays whom"
- `backend/src/services/groupService.js`: group rules and SQL queries
- `backend/src/routes/`: reads and checks the request, then calls the service
- `backend/src/db/schema.sql`: the tables
- `frontend/src/pages/` and `frontend/src/components/`: the screens and their forms

## Questions

**1. How do you split an amount that doesn't divide equally, and why must the shares add up exactly?**

I divide with whole paise and round down, then give the leftover paise one each to the first members. ₹100.00 among 3 is 3333 each with 1 paisa left, so it becomes 3334 + 3333 + 3333. If the shares didn't add up to the total, money would appear or disappear: the payer would get back slightly more or less than they should, the group's balances would no longer add up to zero, and the error would grow with every expense.

**2. Do you store balances or calculate them from expenses each time? What is the trade-off?**

I calculate them each time from the expenses, their shares and the payments. There is only one source of truth, so a balance can't disagree with the expense list. The cost is that opening a group reads all its expenses, which is fine for a trip but slow for a group with many thousands. Stored balances are quick to read, but every write has to update them in the same transaction, and a bug there would leave wrong numbers behind. I do store each member's share of an expense, so an old expense keeps its original split.

## Assumptions

- Any member can add an expense paid by any other member, and can record a payment between any two members.
- The extra paisa always goes to the same members (ordered by user id). It is at most 1 paisa per expense.
- A payment can't be more than the payer owes or more than the receiver is owed.
- A payment can be less than ₹1, because the last bit of a debt can be a few paise. The ₹1 to ₹1,00,000 limit is only for expenses.
- An unknown group returns 404, and a group I'm not in returns 403.
- Tokens last 8 hours.

## Bonus features done

Settle up, "who pays whom" suggestions, unit tests, and a layout that works on phones.

## Skipped, or would improve

- Editing and deleting expenses, and changing the members of a group.
- Unequal splits.
- Paging for long expense lists. `GET /groups` also runs two queries per group to work out my balance, which would need one combined query if someone had hundreds of groups.
- A limit on login attempts.
- The token is in `localStorage`, which is simple and survives a refresh, but a script injected into the page could read it. An httpOnly cookie would be safer.
- Tests for the React components.
