const crypto = require("crypto");
global.crypto = crypto;
wrapAsync = require("../utils/wrapAsync");
const express = require("express");
const router = express.Router();

const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("../models/user");
const { saveRedirectUrl } = require("../middleware");
const { isLoggedIn } = require("../middleware");
const userController = require("../controllers/user");

passport.use(new LocalStrategy(
  {
    usernameField: "user[username]",
    passwordField: "user[password]"
  },
  User.authenticate()
));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

router.route("/signup")
// SIGNUP
.get( userController.renderSignupForm)
// SIGNUP - create new user
.post(wrapAsync(userController.createUser)  )
// SIGNUP


router.route("/login")  
// LOGIN
.get( userController.renderLoginForm)
// LOGIN - authenticate (passport middleware add kiya)
.post(saveRedirectUrl, passport.authenticate("local", { failureRedirect: "/login", failureFlash: true }), userController.login
);

// LOGOUT
router.get("/logout",userController.logout);

module.exports = router;