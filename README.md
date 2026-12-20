# Wanderlust

Full-stack travel listing and review platform built with Node.js, Express 5, MongoDB Atlas, EJS, Passport.js, and Cloudinary.

## Live Demo
- https://wanderlust-hc3j.onrender.com *(Free tier — may take ~30–60s to wake up after inactivity)*
- **Demo Account:** Username: `demo` | Password: `Demo@1234` *(or create your own account at `/signup`)*

## Tech Stack
Node.js (`>=20.19.0`), Express 5, MongoDB Atlas, Mongoose, EJS, Bootstrap 5, Passport.js, Cloudinary, Multer, Joi

## Run Locally
```bash
git clone https://github.com/himanshu-m24/Wanderlust.git
cd Wanderlust
npm install
cp .env.example .env   # fill in your values
npm start              # runs on http://localhost:3000
```

## Environment Variables
| Variable | Purpose |
| --- | --- |
| `ATLAS_URL` | MongoDB Atlas connection string *(optional locally; falls back to `127.0.0.1:27017/wanderlust`)* |
| `SECRET` | Express session & `connect-mongo` secret |
| `CLOUD_NAME` | Cloudinary cloud name |
| `CLOUD_API_KEY` | Cloudinary API key |
| `CLOUD_API_SECRET` | Cloudinary API secret |

## Test
```bash
npm test
```
