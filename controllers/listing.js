const Listing = require("../models/listing");

module.exports.index = async (req, res) => {
  let listing = await Listing.find({});

  res.render("listing/index.ejs", { listing });
};

module.exports.newListing = (req, res) => {
  res.render("listing/new.ejs");
};

module.exports.showListing = async (req, res) => {
  let listing = await Listing.findById(req.params.id)
    .populate({
      path: "reviews",
      populate: {
        path: "author",
      },
    })
    .populate("owner");
  if (!listing) {
    req.flash("error", "Cannot find that listing");
    return res.redirect("/listing");
  }

  res.render("listing/show.ejs", { listing });
};

module.exports.createListing = async (req, res) => {
  let newlisting = new Listing(req.body.listing);

  if (req.file) {
    newlisting.image = {
      url: req.file.path,
      filename: req.file.filename,
    };
  }
  newlisting.owner = req.user._id;

  await newlisting.save();
  req.flash("success", "Successfully made a new listing");
  res.redirect("/listing");
};

module.exports.editListing = async (req, res) => {
  let { id } = req.params;
  let listing = await Listing.findById(id);
  let orginalImageurl=listing.image.url;
  orginalImageurl.replace("/upload", "/upload/w_200");
  res.render("listing/edit.ejs", { listing,orginalImageurl });
};

module.exports.updateListing = async (req, res) => {
  let { id } = req.params;
  let listing = await Listing.findById(id);
  if (req.file) {
    listing.image = {
      url: req.file.path,
      filename: req.file.filename,
    };
  }
  Object.assign(listing, req.body.listing);
  await listing.save();
  req.flash("success", "Listing updated successfully");
  res.redirect(`/listing/${id}`);
};

module.exports.deleteListing = async (req, res) => {
  let { id } = req.params;
  await Listing.findByIdAndDelete(id);
  req.flash("success", "Listing deleted successfully");
  res.redirect("/listing");
};
