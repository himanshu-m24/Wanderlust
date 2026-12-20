const crypto = require("crypto");
global.crypto = crypto;

if (process.env.NODE_ENV !== "production") {
  require("dotenv").config();
}

const express = require("express");
const engine = require("ejs-mate");
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const flash = require("connect-flash");
const session = require("express-session");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const MongoStore = require("connect-mongo").default;

const User = require("./models/user");

const isProduction = process.env.NODE_ENV === "production";
const rawAtlasUrl = (process.env.ATLAS_URL || "").trim();
const dbUrl = rawAtlasUrl || (isProduction ? "" : "mongodb://127.0.0.1:27017/wanderlust");
if (!dbUrl) {
  console.error("FATAL: ATLAS_URL environment variable is required in production.");
  process.exit(1);
}

const sessionSecret = (process.env.SECRET || "").trim();
if (!sessionSecret) {
  console.error("FATAL: SECRET environment variable is required.");
  process.exit(1);
}

let port = 3000;
const rawPort = process.env.PORT;
if (rawPort !== undefined && String(rawPort).trim() !== "") {
  const parsedPort = Number(String(rawPort).trim());
  if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
    console.error(`FATAL: Invalid PORT value "${rawPort}". Expected an integer between 1 and 65535.`);
    process.exit(1);
  }
  port = parsedPort;
}

const app = express();
app.engine("ejs", engine);
app.use(methodOverride("_method"));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.set("views", path.join(__dirname, "Views"));
app.set("view engine", "ejs");

async function start() {
  try {
    await mongoose.connect(dbUrl);
    console.log("Connected to MongoDB");
  } catch (err) {
    console.error("FATAL: Failed to connect to MongoDB:", err.message);
    process.exit(1);
  }

  const store = MongoStore.create({
    mongoUrl: dbUrl,
    touchAfter: 24 * 60 * 60,
    crypto: {
      secret: sessionSecret,
    },
  });

  store.on("error", (err) => {
    console.error("Session store error:", err.message);
  });

  const sessionOptions = {
    store,
    secret: sessionSecret,
    resave: false,
    saveUninitialized: true,
    cookie: {
      maxAge: 1000 * 60 * 60 * 24 * 7,
      httpOnly: true,
    },
  };

  app.use(session(sessionOptions));
  app.use(flash());
  app.use(passport.initialize());
  app.use(passport.session());
  passport.use(new LocalStrategy(User.authenticate()));
  passport.serializeUser(User.serializeUser());
  passport.deserializeUser(User.deserializeUser());

  app.use((req, res, next) => {
    res.locals.successMsg = req.flash("success");
    res.locals.errorMsg = req.flash("error");
    res.locals.currentUser = req.user;
    next();
  });

  app.get("/", (req, res) => {
    res.redirect("/listing");
  });

  app.use("/listing", require("./route/listing"));
  app.use("/listing/:id/reviews", require("./route/review"));
  app.use("/", require("./route/user"));

  app.use((req, res) => {
    res.status(404).send("Page not found");
  });

  app.use((err, req, res, next) => {
    const { statuscode = 500, message = "something went wrong" } = err;
    res.status(statuscode).render("listing/error.ejs", { message });
  });

  app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });
}

start();
