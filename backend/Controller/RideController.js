import PriceModel from "../Models/PriceModel.js";
import RideModel from "../Models/RideModel.js";

// --- UTILITY: STANDARDIZED FARE CALCULATOR ---
const calculateFareLogic = (config, distanceKm, durationMin) => {
  let fare = config.baseFare + (distanceKm * config.perKmRate) + (durationMin * config.perMinuteRate);
  if (fare < config.minimumFare) fare = config.minimumFare;
  
  fare *= config.surgeMultiplier;
  const gst = (fare * config.gstPercentage) / 100;
  const finalFare = Math.round(fare + gst);
  
  return { finalFare, gst };
};

// --- HELPER: GET PRICING CONFIG ---
const getPricingConfig = async (city, vehicleType) => {
  const config = await PriceModel.findOne({
    city: { $regex: new RegExp(city, "i") },
    vehicleType
  });

  if (config) return config;

  return {
    baseFare: 20, // Slightly higher default for reliability
    perKmRate: 12,
    perMinuteRate: 1,
    minimumFare: 40,
    surgeMultiplier: 1,
    gstPercentage: 5,
    isFallback: true
  };
};

// @desc    Get fare estimate
export const getFareEstimate = async (req, res) => {
  try {
    const { city, vehicleType, distanceKm, durationMin } = req.body;

    if (!city || !vehicleType || !distanceKm) {
      return res.status(400).json({ success: false, message: "Missing required estimation parameters" });
    }

    const config = await getPricingConfig(city, vehicleType);
    const { finalFare, gst } = calculateFareLogic(config, distanceKm, durationMin);

    res.json({
      success: true,
      estimate: finalFare,
      breakdown: {
        base: config.baseFare,
        tax: Math.round(gst),
        rate: `${config.perKmRate}/km`,
        isSurge: config.surgeMultiplier > 1
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Book a new ride
export const bookNewRide = async (req, res) => {
  try {
    const { pickup, drop, vehicleType, city, distanceKm, durationMin } = req.body;

    // 1. Guard: Check if user already has an active/pending ride
    const activeRide = await RideModel.findOne({
      user: req.user._id,
      status: { $in: ["requested", "accepted", "arrived", "ongoing"] }
    });

    if (activeRide) {
      return res.status(400).json({ 
        success: false, 
        message: "You already have an active ride request. Please complete or cancel it first." 
      });
    }

    // 2. Pricing calculation
    const config = await getPricingConfig(city, vehicleType);
    const { finalFare } = calculateFareLogic(config, distanceKm, durationMin);

    // 3. Create the Ride (Using 'user' to match your Schema)
    const newRide = await RideModel.create({
      user: req.user._id, 
      pickup: {
        address: pickup.address,
        location: { type: "Point", coordinates: [pickup.coords.longitude, pickup.coords.latitude] }
      },
      drop: {
        address: drop.address,
        location: { type: "Point", coordinates: [drop.coords.longitude, drop.coords.latitude] }
      },
      city,
      areaName: pickup.areaName || city,
      vehicleType,
      distanceKm,
      durationMin,
      fare: finalFare,
      otp: Math.floor(1000 + Math.random() * 9000).toString(),
      status: "requested"
    });

    // 🚨 4. REAL-TIME BROADCAST: Notify Nearby Drivers
    const io = req.app.get("socketio");
    // Broadcast to a specific city room so all drivers in that city get a "Top Message"
    io.to(city.toLowerCase()).emit("new_ride_available", {
      rideId: newRide._id,
      pickup: pickup.address,
      fare: finalFare,
      vehicleType
    });

    res.status(201).json({ 
        success: true, 
        message: "Searching for nearby Captains...", 
        ride: newRide 
    });

  } catch (error) {
    console.error("BOOK RIDE ERROR:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get user ride history with Pagination
export const getUserRides = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 10;
    const skip = (page - 1) * limit;

    // Standardized to 'user' as per your Schema
    const rides = await RideModel.find({ user: req.user._id })
      .populate('driver', 'fullName phone vehicleDetails')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(); // Faster performance for read-only

    const total = await RideModel.countDocuments({ user: req.user._id });

    res.json({ 
      success: true, 
      rides,
      pagination: {
        total,
        pages: Math.ceil(total / limit),
        currentPage: page
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


 