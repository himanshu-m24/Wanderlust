const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const reviewSchema = require("./review.js");

const listingSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },

  description: {
    type: String,
  },

  image: {
    filename: String,
    url: String,
  },

  price: {
    type: Number,
    required: true,
  },

  location: {
    type: String,
    required: true,
  },

  country: {
    type: String,
    required: true,
  },

  reviews: [
    // ObjectId ek special datatype hai jo Mongoose ke Schema.Types ke andar defined hai

    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Review",
    },
  ],

  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
});

listingSchema.post("findOneAndDelete", async function (listing) {
  if (listing) {
    await reviewSchema.deleteMany({ _id: { $in: listing.reviews } });    
  }
}); 

const Listing = mongoose.model("Listing", listingSchema);

module.exports = Listing;
