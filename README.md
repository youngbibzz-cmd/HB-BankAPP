# HB BankAPP

HB BankAPP is a React banking sandbox connected to an Express and MongoDB API in `backend/`. Authentication, balances, transactions, transfers, bill payments, savings, fixed deposits, and loan requests use the backend. All money movement is simulated; no real bank, biller, lender, or payment provider is contacted.

## Run locally

1. In `backend/`, run `npm install` and `npm run setup` if you have not configured the backend before.
2. Set `MONGO_URI` to an Atlas or replica-set MongoDB URI in `backend/.env`. Set a private `ADMIN_PASSWORD` of at least 10 characters. Keep `.env` private.
3. Start the API in `backend/` with `npm run dev:server`.
4. In the repository root, run `npm install` and `npm run dev`. Open `http://127.0.0.1:5175`.

The frontend proxies `/api` requests to `http://127.0.0.1:8081`. MongoDB transactions require Atlas or a replica-set enabled local deployment.

## Deploy to Render

This repository includes `render.yaml` for a single Node web service that builds the React client and serves it with the Express API. In Render, create a Blueprint from this repository and provide the private `MONGO_URI` for the dedicated `hb_bankapp_sandbox` database and a private `ADMIN_PASSWORD` (10–128 characters). Render generates `JWT_SECRET`. The service exposes `/api/health` for its health check.

Keep credentials in Render’s private environment settings; do not commit `.env` files. All banking operations in this sandbox are simulated.

## Admin loan review

Select **Admin** on the sign-in page and use the administrator credentials configured in `backend/.env`. Only an authenticated administrator can accept or decline pending requests. Decisions update application status only; they do not disburse funds. The server checks roles on protected routes, so changing the UI or local token cannot grant admin access.

## Sandbox scope

- Customer registration and sign in with hashed passwords and expiring JWT sessions
- Simulated deposits, withdrawals, transfers, bills, and airtime
- Savings goals and fixed deposits that return principal only
- Loan requests stored as pending examples, with administrator review

Cards and account preference settings are visual examples. Do not enter real credentials or financial details.
