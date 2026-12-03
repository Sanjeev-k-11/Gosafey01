import { uploadBufferToCloudinary } from "../config/cloudinary.js";
import { Ad } from "../Models/Ad.js";
import OfferModel from "../Models/OfferModel.js";
import RideModel from "../Models/RideModel.js";
import FamousPlaceModel from "../Models/FamousPlaceModel.js";

/* ================= ADMIN ACTIONS ================= */

export const createOffer = async (req, res) => {
  try {
    const {
      code, description, discountType, discountValue, maxDiscount,
      minFare, expiryDate, usageLimit, perUserLimit, firstRideOnly, city, isActive
    } = req.body;
    const offer = await OfferModel.create({
      code, description, discountType, discountValue, maxDiscount,
      minFare, expiryDate, usageLimit, perUserLimit, firstRideOnly, city, isActive
    });
    res.status(201).json({ success: true, message: "Offer created", offer });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteOffer = async (req, res) => {
  try {
    const offer = await OfferModel.findByIdAndDelete(req.params.id);
    if (!offer) return res.status(404).json({ success: false, message: "Offer not found" });
    res.json({ success: true, message: "Offer deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllOffersAdmin = async (req, res) => {
  try {
    const offers = await OfferModel.find().sort({ createdAt: -1 });
    res.json({ success: true, offers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const toggleOfferStatus = async (req, res) => {
  try {
    const offer = await OfferModel.findById(req.params.id);
    if (!offer) return res.status(404).json({ success: false, message: "Offer not found" });
    offer.isActive = !offer.isActive;
    await offer.save();
    res.json({ success: true, message: "Offer status updated" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
 
export const getAvailableOffers = async (req, res) => {
  try {
    const { city } = req.query;
    const userId = req.user._id;  
 
    const allOffers = await OfferModel.find({
      isActive: true,
      expiryDate: { $gt: new Date() },
      $or: [{ city: "All" }, { city: city }]
    });
 
    const filteredOffers = await Promise.all(
      allOffers.map(async (offer) => { 
        const usageCount = await RideModel.countDocuments({
          user: userId,
          couponUsed: offer.code,
          status: { $ne: "cancelled" }
        });
 
        if (usageCount < offer.perUserLimit) {
          return offer;
        }
        return null;
      })
    );
 
    const finalOffers = filteredOffers.filter(o => o !== null);

    res.json({ success: true, offers: finalOffers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const validateCoupon = async (req, res) => {
  try {
    const { code, fare, city } = req.body;
    const userId = req.user._id;

    if (!code || typeof code !== "string") {
      return res.status(400).json({ success: false, message: "Coupon code is required" });
    }

    const offer = await OfferModel.findOne({ code: code.trim().toUpperCase(), isActive: true });

    // 1. Basic Validity
    if (!offer) return res.status(404).json({ success: false, message: "Invalid Coupon Code" });
    if (offer.isExpired()) return res.status(400).json({ success: false, message: "Coupon Expired" });
    if (offer.usedCount >= offer.usageLimit) return res.status(400).json({ success: false, message: "Coupon limit reached" });
    
    // 2. Minimum Fare Check
    if (fare < offer.minFare) return res.status(400).json({ success: false, message: `Min fare ₹${offer.minFare} required` });

    // 3. City Check
    if (offer.city !== "All" && offer.city.toLowerCase() !== (city || "").toLowerCase()) {
        return res.status(400).json({ success: false, message: "Not available in your city" });
    }

    // 4. First Ride Check
    if (offer.firstRideOnly) {
      const completedRides = await RideModel.countDocuments({ user: userId, status: "completed" });
      if (completedRides > 0) return res.status(400).json({ success: false, message: "Only for first-time riders" });
    }

    // 5. Per User Limit Check
    const userUsageCount = await RideModel.countDocuments({ user: userId, couponUsed: offer.code, status: "completed" });
    if (userUsageCount >= offer.perUserLimit) {
      return res.status(400).json({ success: false, message: "You have already used this coupon" });
    }

    // 6. Calculate Discount
    let discount = 0;
    if (offer.discountType === "percentage") {
      discount = (fare * offer.discountValue) / 100;
      if (offer.maxDiscount > 0 && discount > offer.maxDiscount) discount = offer.maxDiscount;
    } else {
      discount = offer.discountValue;
    }

    res.json({
      success: true,
      message: "Coupon Applied!",
      discount: Math.round(discount),
      finalFare: Math.round(fare - discount),
      code: offer.code
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
  

 
// --- 1. ADMIN: GET ALL BANNERS ---
export const getBanners = async (req, res) => {
  try {
    const banners = await Ad.find().sort({ updatedAt: -1 });
    res.json({ success: true, banners });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// --- 2. ADMIN: ADD NEW BANNER ---
export const addBanner = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "Image required" });
    }

    const imageUrl = await uploadBufferToCloudinary(req.file.buffer, "login_banners");

    // Multiple banner support: Naya document banayein
    const banner = await Ad.create({ 
      imageUrl, 
      isActive: true 
    });

    res.json({ success: true, message: "Banner Added", banner });
  } catch (error) {
    res.status(500).json({ success: false, message: "Upload failed" });
  }
};

// --- 3. ADMIN: TOGGLE STATUS (ENABLE/DISABLE) ---
export const toggleBannerStatus = async (req, res) => {
  try {
    const banner = await Ad.findById(req.params.id);
    if (!banner) return res.status(404).json({ success: false, message: "Not found" });

    banner.isActive = !banner.isActive;
    await banner.save();

    res.json({ success: true, message: "Status Updated" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// --- 4. ADMIN: DELETE BANNER ---
export const deleteBanner = async (req, res) => {
  try {
    await Ad.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Banner Deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// --- 5. USER SIDE: GET ONE RANDOM ACTIVE BANNER ---
// Yeh function aapke UserRoute.get("/login-ad") ke liye hai
export const getLoginAd = async (req, res) => {
  try {
    //pool mein se sirf Active banners uthao
    const activeBanners = await Ad.find({ isActive: true });

    if (activeBanners.length === 0) {
      return res.json({ success: true, imageUrl: null });
    }

    // Logic: Randomly pick ONE banner
    const randomIndex = Math.floor(Math.random() * activeBanners.length);
    const selectedBanner = activeBanners[randomIndex];

    res.json({ success: true, imageUrl: selectedBanner.imageUrl });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


export const getFamousPlaces = async (req, res) => {
  try {
    const { city } = req.query; // Optional: City wise filter
    let query = { isActive: true };
    if (city) query.city = { $regex: city, $options: "i" };

    const places = await FamousPlaceModel.find(query).sort({ name: 1 });
    res.status(200).json({ success: true, places });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add Famous Place (Admin Only)
 