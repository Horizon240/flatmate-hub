# Flatmate Hub

A full-stack **MERN** application designed to eliminate the friction of managing shared flat and PG expenses. Roommates can create or join a household using an invite code, log shared bills, view simplified net balances, and confirm settlements without messy spreadsheets or awkward reminders.

---

## Core Features

- **JWT Authentication:** Secure user registration, login, and protected routes using `bcryptjs` password hashing and JSON Web Tokens.
- **Household Management:** Create a new flat/PG group with an auto-generated 6-character invite code, or join an existing one.
- **Smart Bill Logging:** Add shared expenses (rent, utility, maid/cook, grocery, other) with equal split calculation performed in **integer paise** to prevent floating-point rounding drift.
- **Automated Debt Simplification:** Implements a greedy min-cash-flow algorithm (`simplifyDebt.js`) to calculate net balances and produce the minimum number of transactions required to settle up.
- **Mutual-Confirmation Settlements:** Debtors mark a payment as paid (`pending`), and the receiver confirms receipt (`confirmed`) to update the household ledger.
- **Validation & Error Handling:** Request validation via **Zod**, centralized Express error middleware handling Mongoose `CastError`, duplicate keys (`11000`), and `ValidationError` cleanly.

---

## Tech Stack

- **Frontend:** React 18 (Vite), React Router DOM, Axios (with JWT interceptors)
- **Backend:** Node.js, Express.js, Zod, JSON Web Token, bcryptjs
- **Database:** MongoDB Atlas (via Mongoose)
- **AI Dev Tool:** [CodeZero (`frigga.code0`)](https://marketplace.visualstudio.com/items?itemName=frigga.code0) VS Code Extension

---

## Project Structure

```text
flatmate-hub/
├── server/
│   ├── src/
│   │   ├── config/db.js          # MongoDB connection
│   │   ├── models/               # User, Household, Bill, Settlement
│   │   ├── routes/               # auth, household, bill, settlement
│   │   ├── controllers/          # Business logic
│   │   ├── middleware/           # auth, validate, errorHandler
│   │   ├── utils/                # asyncHandler, simplifyDebt
│   │   └── server.js             # Express entry point
│   ├── .env.example
│   └── package.json
├── client/
│   ├── src/
│   │   ├── api/axios.js          # Pre-configured Axios with JWT interceptor
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/                # AuthPage, Dashboard, AddBill
│   │   └── App.jsx               # Routing & ProtectedRoute
│   └── package.json
├── README.md
└── CODE0_USAGE.md