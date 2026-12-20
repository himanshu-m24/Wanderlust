# Wanderlust

A full-stack travel listing and review platform built with Node.js, Express 5, MongoDB Atlas, EJS, Passport.js, and Cloudinary.

## Live Demo

- **App:** https://wanderlust-hc3j.onrender.com
- **Listings:** https://wanderlust-hc3j.onrender.com/listing

> **Note:** Hosted on Render's free tier — the first request after 15 minutes of inactivity may take ~30–60 seconds to wake up.

## Demo Account & Access

For security reasons, no real admin credentials are committed to this public repository.

To try authenticated features (creating, editing, or deleting your own listings and posting reviews):
1. Open [Sign up](https://wanderlust-hc3j.onrender.com/signup).
2. Create a free account with any username, email, and password.
3. Log in and explore **Add New Listing**, reviews, edit, and delete flows.

## Features

- Browse all travel listings with responsive cards and detail pages
- User authentication (Sign up, Log in, Log out) with Passport Local & MongoDB-backed sessions (`connect-mongo`)
- Full CRUD for listings with owner authorization checks
- Image upload directly to Cloudinary (`jpeg`, `png`, `jpg`) via Multer
- Star-rated reviews with author authorization checks
- Server-side validation with Joi and flash feedback messages
- Startup validation for required environment variables (`ATLAS_URL` in production, `SECRET`, valid `PORT`)

## Tech Stack

- **Backend:** Node.js (`>=20.19.0`), Express 5, Mongoose 9
- **Views / UI:** EJS, `ejs-mate`, Bootstrap 5, Font Awesome
- **Database & Sessions:** MongoDB Atlas, `connect-mongo`
- **Auth:** Passport.js, `passport-local`, `passport-local-mongoose`
- **Media Storage:** Cloudinary, Multer, `multer-storage-cloudinary`
- **Validation:** Joi
- **Deployment:** Render (`render.yaml`)

## Project Structure

```text
├── app.js              # Express app setup, DB connection, sessions, routes
├── cloudConfig.js      # Cloudinary & Multer storage configuration
├── middleware.js       # Auth, ownership, and Joi validation middleware
├── schema.js           # Joi validation schemas
├── init.js             # Sample listing seed data (local MongoDB only)
├── render.yaml         # Render Blueprint configuration (free plan)
├── controllers/        # Route handler logic (listing, review, user)
├── models/             # Mongoose models (Listing, Review, User)
├── route/              # Express routers
├── public/             # Static CSS & JS assets
├── utils/              # Async wrapper & custom ExpressError
├── Views/              # EJS templates & layouts
└── test/               # Built-in node:test startup & edge-case tests
```

## Run Locally

### Prerequisites
- Node.js `>=20.19.0`
- MongoDB (local instance running on `127.0.0.1:27017` or a MongoDB Atlas cluster)
- Cloudinary account for image uploads

### Setup

1. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/himanshu-m24/Wanderlust.git
   cd Wanderlust
   npm install
   ```

2. Create a `.env` file in the project root (see `.env.example`):
   ```env
   ATLAS_URL=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
   SECRET=<strong-random-session-secret>
   CLOUD_NAME=<your-cloudinary-cloud-name>
   CLOUD_API_KEY=<your-cloudinary-api-key>
   CLOUD_API_SECRET=<your-cloudinary-api-secret>
   ```
   *(If `ATLAS_URL` is omitted locally, the app falls back to `mongodb://127.0.0.1:27017/wanderlust`.)*

3. Start the server:
   ```bash
   npm start
   ```
   Open `http://localhost:3000` (redirects to `/listing`).

### Run Tests

```bash
npm test
```

Uses Node's built-in `node:test` runner (no extra test dependencies required) to verify startup config validation, `PORT` handling, exact `Views/` casing, redirects, 404 handling, session cookies, secret-free logs, and git hygiene.

## Environment Variables (Render / Production)

| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | Recommended | Set to `production` |
| `ATLAS_URL` | Yes (prod) | MongoDB Atlas connection string (allow `0.0.0.0/0` in Network Access for Render) |
| `SECRET` | Yes | Strong random secret used for Express sessions & `connect-mongo` |
| `CLOUD_NAME` | Yes (uploads) | Cloudinary cloud name |
| `CLOUD_API_KEY` | Yes (uploads) | Cloudinary API key |
| `CLOUD_API_SECRET` | Yes (uploads) | Cloudinary API secret |
| `PORT` | Optional | Automatically injected by Render (defaults to `3000` locally) |

## Deployment (Render)

1. Push the repository to GitHub (`main`).
2. On Render Dashboard, create a **Web Service** (Free tier) connected to this repository:
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
3. Add the required environment variables above.
4. Deploy and verify `Connected to MongoDB` and `Server is running on port ...` in the logs.

*(A `render.yaml` Blueprint with `plan: free` is also included.)*
