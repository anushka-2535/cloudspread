# CloudSpend

CloudSpend is a full-stack MERN cloud cost and budget management platform.

## Prerequisites

- Node.js 18+
- MongoDB 6+
- MongoDB replica set for transactional CSV imports

## Install

```bash
npm install
cd frontend
npm install
```

## Configure

Create `backend/.env` from `backend/.env.example` and set:

- `MONGODB_URI`
- `JWT_SECRET` to a long random value
- `SEED_ADMIN_EMAIL`
- `SEED_ADMIN_PASSWORD` (at least 12 characters)

Create `frontend/.env` from `frontend/.env.example` if the API URL differs from `http://localhost:5000/api`.

## Seed the initial Admin

```bash
npm run seed
```

The password is never committed to source control.


## Run

Start MongoDB, then start the API:

```bash
npm run dev
```

Start the frontend in a second terminal:

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173`.

## Build and test

```bash
cd frontend
npm run build
```

The CSV import preview validates every row before confirmation. Confirmation uses a MongoDB transaction, so MongoDB must run as a replica set for transactional imports.

## Local test credentials

The initial Admin uses the values configured by `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `backend/.env`. Keep these credentials private and use unique values outside local testing.

## Developer test account

Employee accounts are created by an Admin from Team Management. The Admin sets the employee's email and temporary password and shares them securely. Employees can view dashboard, services, expenses, alerts, reports, and settings. They can add expenses and edit only their own manually created expenses. Budgets, CSV imports, team management, and expense deletion are admin-only.

## Resource request and approval workflow

Employees (stored as the `Developer` role for compatibility) can submit a cloud service request with a monthly cost estimate and business justification. Admins review requests, see the projected monthly budget impact, and approve or reject them. An approval that exceeds the budget, or has no configured budget, requires an explicit override confirmation.

Approval does not create an expense. Record actual costs separately from **Expenses** and optionally link them to an approved request. Linked expenses inherit the request's department; employee-entered expenses use the employee's department. Admins can assign departments to team members and manually entered expenses.

After updating an existing database, backfill department values before using department reports:

```bash
npm run migrate:departments
```

The Admin dashboard includes request counts, approved resource estimates, department spending, and exceeded-budget alerts. The Employee dashboard shows personal request status, approved resources, estimated monthly cost, and actual expenses.
Employee expense lists, dashboards, and reports are scoped to the employee's assigned department; Admins retain organization-wide expense visibility.

## Load understandable example data

```bash
npm run seed:demo
```

This repeat-safe command adds seven example cloud services and 48 expense records across the current year, assigned across Engineering, Product, Data & Analytics, and Finance. It adds monthly budgets where none exist and does not overwrite existing monthly budgets. These department names are suggestions in the team and expense forms; custom department names remain supported.

## Completed modules

- JWT login and role-protected routes
- Dashboard statistics, monthly trend, provider/service charts, and alerts
- Cloud service search and provider/status management
- Expense CRUD, permissions, filters, pagination, and alert recalculation
- CSV template, preview, row validation, duplicate detection, and transactional confirmation
- Monthly budgets and threshold alerts
- Filtered reports and CSV export
- Team creation, editing, activation/deactivation, role assignment, and password reset
- Profile updates and password changes with current-password verification
- Employee resource requests, admin budget-aware approval, and linked actual expense tracking
