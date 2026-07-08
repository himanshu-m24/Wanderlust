const express = require("express");
const cookieParser = require("cookie-parser");
const session = require("express-session");
const flash = require("connect-flash");
const path = require("path");

const app = express();

// EJS Setup


app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));


// Middleware


app.use(cookieParser("mysecretkey"));

// Session Configuration
const sessionOptions = {
  secret: "mysupersecretstring",
  resave: false,
  saveUninitialized: false,
};

app.use(session(sessionOptions));

app.use(flash());

// Flash messages ko har EJS page me available kara do
app.use((req, res, next) => {
  res.locals.successMsg = req.flash("success");
  // ← session se message nikala aur locals mein daal diya
  // successMsg = ["This is a success message"]
  
  res.locals.errorMsg = req.flash("error");
  // errorMsg = []  ← khali
  
  next();
  // ⚠️ flash message session se DELETE ho gaya!
});


// Routes


// Example:
// URL: localhost:4100/register?name=Yash
app.get("/register", (req, res) => {
  let { name = "anonymous" } = req.query;  
  // name = "Yash"
  
  req.session.name = name;  
  // session mein save kiya → { name: "Yash" }
  
  if (name === "anonymous") {
    // Kaam 1 — SET: message save karo session mein
    // Kaam 2 — GET: message nikalo aur DELETE karo session se
    req.flash("error", "This is an error message");
  } else {
    req.flash("success", "This is a success message");
    // ← session mein temporarily save hua
    // { flash: { success: ["This is a success message"] } }
  }
  
  res.redirect("/hello");  // ← /hello pe bheja
}); //Redirect hone se pehle middleware chalta hai:


app.get("/hello", (req, res) => {
  res.render("page", { name: req.session.name });
  // name = "Yash"
  // successMsg aur errorMsg → res.locals se automatically available hain
});

app.get("/test", (req, res) => {
  res.send("Test successful");
});

// Cookie Example


app.get("/set", (req, res) => {
  res.cookie("name", "yash", {
    signed: true,
    maxAge: 1000 * 60 * 60,
  });

  res.send("Signed Cookie Set");
});

app.get("/get", (req, res) => {
  console.log("Normal Cookies:", req.cookies);
  console.log("Signed Cookies:", req.signedCookies);

  res.json(req.signedCookies);
});


// Session Counter


app.get("/reqcount", (req, res) => {
  if (req.session.count) {
    req.session.count++;
  } else {
    req.session.count = 1;
  }

  res.send(`You visited this route ${req.session.count} times`);
});


// Start Server


app.listen(4100, () => {
  console.log("Server is running on port 4100");
});