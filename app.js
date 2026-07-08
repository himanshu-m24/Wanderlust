const crypto = require("crypto");
global.crypto = crypto;
const express = require("express");
engine = require("ejs-mate");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const wrapAsync = require("./utils/wrapAsync");
const ExpressError = require("./utils/ExpressError");
const methodOverride = require("method-override");
const { listingSchema, reviewSchema } = require("./schema");
const flash = require('connect-flash');
const session =require("express-session");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./models/user");
const MongoStore = require("connect-mongo").default;

app.engine("ejs", engine);
const review= require("./models/review")
const Listing = require("./models/listing");
const { wrap } = require("module");


app.use(methodOverride("_method"));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");

app.use(express.static(path.join(__dirname, "public")));

// index.js
require('dotenv').config()
// or import 'dotenv/config' // for esm
if (process.env.NODE_ENV !=='production') {
  require('dotenv').config();
}
console.log(`Hello ${process.env.CLOUD_NAME}`); // Hello root
console.log(`API Key: ${process.env.CLOUD_API_KEY}`);
console.log(`API Secret: ${process.env.CLOUD_API_SECRET}`);

main()
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => console.log(err));

async function main() {
  await mongoose.connect("mongodb+srv://quantam2024_db_yash:OY20n4iDYG0YFy9a@cluster0.f61xwjm.mongodb.net/?appName=Cluster0");
  
}

const store= MongoStore.create({
  mongoUrl: "mongodb+srv://quantam2024_db_yash:OY20n4iDYG0YFy9a@cluster0.f61xwjm.mongodb.net/?appName=Cluster0",
  touchAfter: 24 * 60 * 60,
  crypto:{
    secret: process.env.SECRET
  }
})

store.on("error", function(e){  
  console.error("Session store error:", e);
});

const sessionOptions = {
  store: store,
  secret: process.env.SECRET,
  resave: false,
 saveUninitialized: true, 
  cookies :{

    expires: Date.now() + 1000 * 60 * 60 * 24 * 7, // 1 week
   maxAge: 1000 * 60 * 60 * 24 * 7,
    httpOnly: true
  }
}
 
app.use(session(sessionOptions));
app.use(flash());
app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser())


app.use((req,res,next)=>{
   res.locals.successMsg = req.flash("success");
   res.locals.errorMsg = req.flash("error");
   res.locals.currentUser = req.user;
   next();
})

let validateListing=(req, res, next) => {
  let { error } = listingSchema.validate(req.body);
  
  if (error) {
let errMsg = error.details.map((el) => el.message).join(",");
    throw new ExpressError(400, errMsg);
  }else {
    next();
  }
};

let validateReview=(req, res, next) => {
  let { error } = reviewSchema.validate(req.body);  
  if (error) {
    let errMsg = error.details.map((el) => el.message).join(",");
    throw new ExpressError(400, errMsg);
  }else {
    next();
  }
};

app.use("/listing", require("./route/listing"));
app.use("/listing/:id/reviews", require("./route/review"));
app.use("/", require("./route/user"));



app.get("/demouser", async (req, res) => {

  let fakeuser = new User({
    username: "demouser",
    email: "yash@123.in"
  });

  
// user save karo + password hash karo + authentication setup karo
  let registeredUser = await User.register(fakeuser, "demopassword"
  );

  res.send(registeredUser);
});


 
app.use((req,res)=>{
 res.status(404).send("Page not found");

});


app.use((err, req, res, next) => {
  let { statuscode = 500, message = "something went wrong" } = err;
  res.status(statuscode).render("listing/error.ejs", { message });
});

app.listen(3000, () => {
  console.log("Server is running on port 3000");
});
