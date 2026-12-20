const crypto = require("crypto");
global.crypto = crypto;

const express = require("express");
const router = express.Router();
const { listingSchema, reviewSchema } = require("../schema");
const Listing = require("../models/listing");
const wrapAsync = require("../utils/wrapAsync");
const ExpressError = require("../utils/ExpressError");
const {isLoggedIn, isOwner,validateListing} = require("../middleware.js");
const  listingController = require("../controllers/listing.js");

const multer  = require('multer')
const { storage } = require("../cloudConfig");
const upload = multer({ storage: storage })




router.get("/", wrapAsync(listingController.index));
  
// new routes
router.get("/new", isLoggedIn, wrapAsync(listingController.newListing));

// show routes

router.route("/:id")
// 
.get(wrapAsync(listingController.showListing))
 // update routes
.put(isLoggedIn, isOwner,upload.single('listing[image]'), validateListing, wrapAsync(listingController.updateListing))
// delete routes
.delete(isLoggedIn, isOwner, wrapAsync(listingController.deleteListing));

// create routes
router.post("/post", isLoggedIn, upload.single('listing[image]'), validateListing, wrapAsync(listingController.createListing));

// edit routes
router.get("/:id/edit", isLoggedIn, isOwner, wrapAsync(listingController.editListing));





module.exports = router;