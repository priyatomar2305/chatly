# Simple MERN Chat App

Beginner-friendly one-to-one chat using React + Vite, Express, MongoDB, JWT HTTP-only cookies and Socket.IO.

## Requirements
- Node.js 18+
- MongoDB running locally, or a MongoDB connection string

## Setup
1. Copy `server/.env.example` to `server/.env` and set `JWT_SECRET` to a long random secret.
2. Copy `client/.env.example` to `client/.env`.
3. In one terminal: `cd server && npm install && npm run dev`
4. In another terminal: `cd client && npm install && npm run dev`
5. Open `http://localhost:5173`. Create two accounts in separate browser profiles/incognito windows to test messaging.

The backend saves messages before emitting them. MongoDB is the permanent message store; refreshing does not remove history.

## Notes
- Authentication is held in an HTTP-only cookie; the browser JavaScript cannot read the JWT.
- For local development, frontend and backend use separate localhost ports. Cookie settings and CORS allow credentials.
- For production, use HTTPS and set `COOKIE_SECURE=true`; deploy frontend/backend on compatible domains and configure the exact `CLIENT_URL`.
- Automated backend API tests: `cd server && npm test` (MongoDB must be available). A real two-browser end-to-end test should also be performed manually; this repository does not claim that browser-based E2E testing was executed.
