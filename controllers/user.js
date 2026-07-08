const User = require("../models/user");

module.exports.renderSignupForm =  (req, res) => {
  res.render("users/signup.ejs"); 
}

module.exports.createUser = async (req, res, next) => {
    try {
      let { username, email, password } = req.body.user;
      let newUser = new User({ username, email });
      // Naya user create karo, password ko securely hash karke DB me save karo
      let registeredUser = await User.register(newUser, password);
      req.login(registeredUser, (err) => {
        if (err) {
          return next(err);
        }
       req.flash("success", "Welcome to Wanderlust!");
        res.redirect("/listing");
      });
      } catch (e) {
      req.flash("error", e.message);
      res.redirect("/signup");
    }
  }

  module.exports.renderLoginForm = (req, res) => {  
  res.render("users/login.ejs");  
}

module.exports.login = async (req, res) => {
    req.flash("success", "Welcome back!");
    let redirectUrl = res.locals.redirectUrl || "/listing";
    res.redirect(redirectUrl);
  }

  module.exports.logout =  (req, res, next) => {
  req.logout((err) => {
    if (err) {
      return next(err); 
    }

    req.flash("success", "Successfully logged out");
    res.redirect("/listing");
  });
}