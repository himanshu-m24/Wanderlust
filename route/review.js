const express = require("express");
const router = express.Router({ mergeParams: true });

const Listing = require("../models/listing");
const Review = require("../models/review");

const { reviewSchema } = require("../schema");
const wrapAsync = require("../utils/wrapAsync");
const ExpressError = require("../utils/ExpressError");
const {isReviewAuthor, isLoggedIn, validateReview}=require("../middleware");

const reviewController = require("../controllers/review");


// create review routes
router.post("/", isLoggedIn, validateReview, wrapAsync(reviewController.createReview));



// delte review routes
router.delete("/:reviewId", isLoggedIn, isReviewAuthor, wrapAsync(reviewController.deleteReview));

module.exports = router;  