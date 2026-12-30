# MetroMany

MetroMany is split into two independently runnable applications:

```text
frontend/   Bun static web server and UI
backend/    Bun API server, MySQL connection, authentication endpoints
mobile/     Expo Android application for the same MetroMany account and API
```

## MySQL setup

1. Make sure MySQL is running.
2. Run `backend/database/schema.sql` in MySQL Workbench or the MySQL CLI.
3. Copy `backend/.env.example` to `backend/.env` and set your MySQL password in `MYSQL_URL`.

For the provided Laragon/phpMyAdmin setup, database management is available at [http://localhost:90/phpmyadmin/](http://localhost:90/phpmyadmin/) and the default local connection is `mysql://root:@127.0.0.1:3306/metromany`.

Login intentionally uses only email/mobile + password. There is no OTP mechanism.

## Run both services

Terminal 1:

```bash
cd backend
bun run dev
```

Terminal 2:

```bash
cd frontend
bun run dev
```

Open http://localhost:3000. The frontend calls the backend at http://localhost:4000.

## Android app

The Android app is in `mobile/` and uses the same backend API. Set the API URL in `mobile/src/config.ts`, then run:

```bash
cd mobile
npm install
npm run start
```

Open the Expo URL in Expo Go, or create a standalone Android build with the configured EAS profile.

Before production, replace the demo SHA-256 password hash with Argon2id, add secure HTTP-only sessions, rate limiting, password-reset email, and the remaining profile/matching/biodata modules.
