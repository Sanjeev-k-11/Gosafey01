import React, { useState, useEffect, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Map, { Marker, Source, Layer } from "react-map-gl";
import 'mapbox-gl/dist/mapbox-gl.css';
import MapControls from '../component/MapControls';
import {
  ArrowRight, ShieldCheck, Bike, Car, Truck,
  User, Phone, Navigation, Loader2,
  ChevronLeft, Target, X, Star,
  MapPin, Clock, Home, Briefcase, Heart, Sparkles, Gift, CreditCard,
  AlertTriangle, AlertCircle
} from "lucide-react";
import { AppContext } from "../context/AppContext";
import LocationPicker from "./LocationPicker";
import PromoSheet from "./PromoSheet";
import toast from "react-hot-toast";

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;

// Helper for Geocoding Addresses
const buildIndianAddress = (features) => {
  if (!features || features.length === 0) return { fullAddress: "Unknown Location", city: "Unknown", areaName: "Unknown" };
  const firstFeature = features[0];
  const context = firstFeature.context || [];
  const getFromCtx = (type) => context.find((c) => c.id.startsWith(type))?.text;
  const landmark = firstFeature.text; // e.g., LPU, BH1
  const locality = getFromCtx("neighborhood") || getFromCtx("locality");
  const city = getFromCtx("place");
  const district = getFromCtx("district");
  const state = getFromCtx("region");
  const pincode = getFromCtx("postcode");

  const fullAddress = [landmark, locality && locality !== landmark ? locality : null, city || district, state, pincode].filter(Boolean).join(", ");
  return { fullAddress, areaName: landmark || locality || "Current Area", city: city || district || "Unknown City" };
};

const drawerVariants = {
  expanded: { y: 0, transition: { type: "spring", damping: 25, stiffness: 200 } },
  minimized: { y: "68%", transition: { type: "spring", damping: 25, stiffness: 200 } }
};

const CaptainBikeMarker = () => (
  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="relative flex items-center justify-center">
    <div className="w-12 h-12 bg-[#FFD700] rounded-full border-4 border-white shadow-2xl flex items-center justify-center">
      <Bike size={24} className="text-black" strokeWidth={2.5} />
    </div>
  </motion.div>
);

const CustomOrangeMarker = () => (
  <div className="relative flex items-center justify-center">
    <div className="absolute w-12 h-12 bg-orange-500/20 rounded-full animate-ping" />
    <div className="relative bg-orange-500 p-2.5 rounded-2xl border-4 border-white shadow-2xl flex items-center justify-center">
      <div className="w-3 h-3 bg-white rounded-full shadow-inner" />
    </div>
  </div>
);

const BookRide = () => {
  const { authAxios, isAuthLoading, user } = useContext(AppContext);
  const navigate = useNavigate();
  const mapRef = useRef(); 

  // Core States
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isSyncing, setIsSyncing] = useState(true);
  const [locationData, setLocationData] = useState({ pickup: null, drop: null });
  const [userLivePos, setUserLivePos] = useState(null);
  const [routeInfo, setRouteInfo] = useState({ polyline: null, distance: 0, duration: 0 });
  const [selectedVehicle, setSelectedVehicle] = useState("Bike");
  const [fareData, setFareData] = useState({});
  const [vehicleAvailability, setVehicleAvailability] = useState({ Bike: true, Auto: true, Cab: true });
  const [confirmedRide, setConfirmedRide] = useState(null);
  const [savedPlaces, setSavedPlaces] = useState([]);
  const [viewState, setViewState] = useState({ longitude: 77.5946, latitude: 12.9716, zoom: 14, pitch: 45, bearing: 0 });
  
  // Promo & Payment States
  const [isPromoOpen, setIsPromoOpen] = useState(false);
  const [appliedOffer, setAppliedOffer] = useState(null);
  const [isAwaitingPayment, setIsAwaitingPayment] = useState(false);

  // --- NEW: Custom Cancellation States ---
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [penaltyData, setPenaltyData] = useState(null); // stores { amount, orderId, rideId } if penalty applies
  
  const VEHICLE_CAPACITY = {
    Bike: 1,
    Auto: 3,
    Cab: 4
  };

  const prevStatusRef = useRef();

  // Load Razorpay Script Dynamically
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    document.body.appendChild(script);
  }, []);

  // Load Saved Locations
  useEffect(() => {
    const fetchSaved = async () => {
      try {
        const res = await authAxios.get("/user/saved-locations");
        if (res.data.success) setSavedPlaces(res.data.data);
      } catch (e) { }
    };
    if (!isAuthLoading) fetchSaved();
  }, [isAuthLoading, authAxios]);

  // Track Live User Position
  useEffect(() => {
    if (!navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { longitude, latitude } = pos.coords;
        setUserLivePos({ longitude, latitude });
      },
      (err) => console.error("GPS Error:", err),
      { enableHighAccuracy: true }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // Re-sync Active Ride on Load
  useEffect(() => {
    const checkActiveRide = async () => {
      try {
        setIsSyncing(true);
        const res = await authAxios.get("/ride/current-active-user");
        if (res.data.success && res.data.ride) {
          const ride = res.data.ride;
           if (ride.isFixedRoute) {
            setConfirmedRide(null);
            setStep(1);
            return;
          }
          const pCoords = { longitude: ride.pickup.location.coordinates[0], latitude: ride.pickup.location.coordinates[1] };
          const dCoords = { longitude: ride.drop.location.coordinates[0], latitude: ride.drop.location.coordinates[1] };
          
          setConfirmedRide(ride);
          setLocationData({ 
            pickup: { address: ride.pickup.address, coords: pCoords }, 
            drop: { address: ride.drop.address, coords: dCoords } 
          });

          setViewState(prev => ({ ...prev, ...pCoords, zoom: 14 }));
          await fetchRouteLine(pCoords, dCoords);

          if ((ride.status === 'completed' || ride.status === 'cancelled') && ride.paymentStatus === 'pending') {
            setIsAwaitingPayment(true); setStep(3); setIsMinimized(false);
          } else {
            setStep(3); if (ride.status === 'ongoing') setIsMinimized(true);
          }
        }
      } catch (err) { 
        console.error("Sync Error:", err);
      } finally { 
        setIsSyncing(false); 
      }
    };
    if (!isAuthLoading) checkActiveRide();
  }, [isAuthLoading, authAxios]);

  // Polling for Ride Status Updates
  useEffect(() => {
    let interval;
    const pollStatus = async () => {
      if (!confirmedRide?._id || step !== 3) return;
      try {
        const res = await authAxios.get(`/ride/status/${confirmedRide._id}`);
        if (res.data.success) {
          const newRide = res.data.ride;
          setConfirmedRide(newRide);
          if (newRide.status === 'completed' || newRide.status === 'cancelled') {
            if (newRide.paymentStatus === 'paid') {
              toast.success("Session Finalized!");
              setIsAwaitingPayment(false);
              setTimeout(() => navigate("/ride-summary", { state: { ride: newRide } }), 1000);
            } else {
              setIsAwaitingPayment(true);
              setIsMinimized(false);
            }
          }
          if (prevStatusRef.current !== newRide.status) {
            if (newRide.status === 'accepted') toast.success("Captain Assigned!");
            if (newRide.status === 'ongoing') { toast.success("Ride Started!"); setIsMinimized(true); }
          }
          prevStatusRef.current = newRide.status;
        }
      } catch (err) { }
    };
    if (confirmedRide?._id && step === 3) {
      pollStatus();
      interval = setInterval(pollStatus, 4000);
    }
    return () => clearInterval(interval);
  }, [confirmedRide?._id, step, authAxios, navigate, isMinimized]);

  // Route Fetching
  const fetchRouteLine = async (p, d) => {
    try {
      const res = await fetch(`https://api.mapbox.com/directions/v5/mapbox/driving/${p.longitude},${p.latitude};${d.longitude},${d.latitude}?geometries=geojson&overview=full&access_token=${MAPBOX_TOKEN}`).then(r => r.json());
      
      if (!res.routes || res.routes.length === 0) return null;

      const data = res.routes[0];
      const geojsonRoute = {
        type: "FeatureCollection",
        features: [{ type: "Feature", geometry: data.geometry }]
      };

      const routeData = {
        polyline: geojsonRoute,
        distance: (data.distance / 1000).toFixed(1),
        duration: Math.round(data.duration / 60)
      };
      
      setRouteInfo(routeData);
      return { distance: data.distance / 1000, duration: Math.round(data.duration / 60) };
    } catch (err) { 
        console.error("Route Fetch Error", err);
        return null; 
    }
  };

  const getRouteAndEstimate = async () => {
    if (!locationData.pickup?.coords || !locationData.drop?.coords) return toast.error("Define pickup/drop points");
    setLoading(true);
    try {
      const driverCheck = await authAxios.get(`/ride/check-drivers?lat=${locationData.pickup.coords.latitude}&lng=${locationData.pickup.coords.longitude}`);
      if (!driverCheck.data.success || driverCheck.data.count === 0) {
        toast.error("No Captains in your area at the moment.");
        setLoading(false);
        return;
      }
      setVehicleAvailability(driverCheck.data.availability || { Bike: true, Auto: true, Cab: true });

      const calculatedRoute = await fetchRouteLine(locationData.pickup.coords, locationData.drop.coords);
      if (!calculatedRoute) throw new Error("Route failed");
 
      const vehicleTypes = ['Bike', 'Auto', 'Cab'];
      const estimates = await Promise.all(
        vehicleTypes.map(type =>
          authAxios.post("/ride/estimate", {
            city: locationData.pickup.city,
            vehicleType: type,
            distanceKm: calculatedRoute.distance,
            durationMin: calculatedRoute.duration
          })
        )
      );

      const newFareData = {};
      estimates.forEach((res, index) => { if (res.data.success) newFareData[vehicleTypes[index]] = res.data.estimate; });
      setFareData(newFareData);
      setStep(2);

      setTimeout(() => {
        mapRef.current?.fitBounds([
          [locationData.pickup.coords.longitude, locationData.pickup.coords.latitude],
          [locationData.drop.coords.longitude, locationData.drop.coords.latitude]
        ], { padding: { top: 100, bottom: 200, left: 50, right: 50 }, duration: 2000 });
      }, 150);

    } catch (err) { toast.error("Fare estimate failed"); } finally { setLoading(false); }
  };

  const handleBookRide = async () => {
    setLoading(true);
    try {
      const res = await authAxios.post("/ride/book", {
        pickup: locationData.pickup, drop: locationData.drop, vehicleType: selectedVehicle, city: locationData.pickup.city,
        areaName: locationData.pickup.areaName, distanceKm: parseFloat(routeInfo.distance), durationMin: routeInfo.duration,
        couponCode: appliedOffer?.code || null, discountApplied: appliedOffer?.discount || 0
      });
      if (res.data.success) {
        toast.success("Protocol Active: Asset Deployed! 🚀");
        setConfirmedRide(res.data.ride);
        setStep(3);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || "Deployment Failed";
      if (errorMsg.toLowerCase().includes("payment") || errorMsg.toLowerCase().includes("settle")) {
        toast.error(errorMsg, { icon: '💳', duration: 6000, style: { borderRadius: '20px', background: '#FFF4E5', color: '#9A3412', fontWeight: '900', fontSize: '12px', border: '2px solid #FB923C', padding: '16px' } });
      } else { toast.error(errorMsg); }
    } finally { setLoading(false); }
  };

  // --- NEW: CANCELLATION LOGIC ---

  const initiateCancel = () => {
    setCancelReason("");
    setPenaltyData(null);
    setShowCancelModal(true);
  };

  const confirmCancellation = async () => {
    if (!cancelReason.trim()) {
      toast.error("Please provide a reason to cancel.");
      return;
    }

    setLoading(true);
    try {
      const res = await authAxios.post("/ride/cancel", { 
        rideId: confirmedRide._id,
        reason: cancelReason 
      });

      if (res.data.success) {
        toast.success(res.data.message || "Cancelled successfully");
        closeAndReset();
      } 
      else if (res.data.requirePayment) {
        // Show Penalty UI inside the modal
        setPenaltyData({
          amount: res.data.amount,
          orderId: res.data.order.id,
          rideId: res.data.rideId,
          currency: "INR"
        });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Cancellation failed");
    } finally {
      setLoading(false);
    }
  };

  const handlePenaltyPayment = () => {
    if (!penaltyData) return;

    const options = {
      key: import.meta.env.VITE_RAZORPAY_KEY_ID, 
      amount: penaltyData.amount * 100, // Razorpay takes paisa
      currency: "INR",
      name: "GoSafe Ride",
      description: "Cancellation Penalty",
      order_id: penaltyData.orderId,
      handler: async (response) => {
        try {
          const verifyRes = await authAxios.post("/ride/verify-cancel-penalty", {
            razorpay_payment_id: response.razorpay_payment_id,
            rideId: penaltyData.rideId,
            amount: penaltyData.amount
          });
          if (verifyRes.data.success) {
            toast.success("Penalty Paid. Ride Cancelled.");
            closeAndReset();
          }
        } catch(err) {
          toast.error("Payment Verification Failed");
        }
      },
      prefill: { name: user?.fullName, contact: user?.phone },
      theme: { color: "#f97316" },
      modal: { ondismiss: () => setLoading(false) }
    };
    const rzp = new window.Razorpay(options);
    rzp.open();
  };

  const closeAndReset = () => {
    setShowCancelModal(false);
    setConfirmedRide(null);
    setStep(1);
    setLocationData({ pickup: null, drop: null });
    setRouteInfo({ polyline: null, distance: 0, duration: 0 });
    setPenaltyData(null);
  };

  // --- Quick Select ---
  const handleQuickSelect = async (place) => {
    if (!place?.coords) return;
    let lon, lat;
    if (place.coords.coordinates) { [lon, lat] = place.coords.coordinates; }
    else { lon = place.coords.longitude; lat = place.coords.latitude; }
    const dropTarget = { address: place.address, coords: { longitude: lon, latitude: lat }, city: place.city || "Unknown", areaName: place.areaName || place.label || "Unknown" };

    if (!userLivePos) { toast.error("GPS Offline"); return; }
    try {
      const res = await fetch(`https://api.mapbox.com/geocoding/v5/mapbox.places/${userLivePos.longitude},${userLivePos.latitude}.json?access_token=${MAPBOX_TOKEN}&country=in&types=poi,address,place&limit=1`).then(r => r.json());
      const addressData = buildIndianAddress(res.features);
      const pickupTarget = { address: addressData.fullAddress, coords: userLivePos, areaName: addressData.areaName, city: addressData.city };
      setLocationData({ pickup: pickupTarget, drop: dropTarget });
      toast.success("Pickup set to Current Location");
    } catch (err) { toast.error("Geocoding failed"); }
  };

  if (isSyncing) return (
    <div className="h-screen w-full bg-slate-50 flex flex-col items-center justify-center">
      <Loader2 className="animate-spin text-orange-500 mb-4" size={40} />
      <p className="text-sm font-black text-slate-400 uppercase tracking-widest">Restoring Session...</p>
    </div>
  );

  return (
    <div className="h-screen w-full bg-[#020617] relative overflow-hidden font-sans">

      {/* Target GPS Button */}
      {step > 1 && (
        <motion.button
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          whileTap={{ scale: 0.9 }} onClick={() => userLivePos && mapRef.current?.flyTo({ center: [userLivePos.longitude, userLivePos.latitude], zoom: 16 })}
          className="absolute top-6 right-6 z-20 p-4 bg-white/80 backdrop-blur-md border border-white/20 rounded-full shadow-2xl text-slate-900 active:bg-orange-500 active:text-white transition-all"
        >
          <Target size={24} />
        </motion.button>
      )}

      {/* Map Interface */}
      <div className="absolute inset-0 z-0">
        {step > 1 ? (
          <Map 
            {...viewState} 
            ref={mapRef} 
            onMove={e => setViewState(e.viewState)} 
            mapStyle="mapbox://styles/mapbox/navigation-day-v1" 
            mapboxAccessToken={MAPBOX_TOKEN}
          >
            <MapControls />
            {routeInfo.polyline && (
              <Source id="route-source" type="geojson" data={routeInfo.polyline}>
                <Layer id="route-outline" type="line" layout={{ "line-join": "round", "line-cap": "round" }} paint={{ "line-color": "#000000", "line-width": 8, "line-opacity": 0.8 }} />
                <Layer id="route-line" type="line" layout={{ "line-join": "round", "line-cap": "round" }} paint={{ "line-color": "#f97316", "line-width": 5 }} />
              </Source>
            )}
            {locationData.pickup?.coords && (
                <Marker longitude={locationData.pickup.coords.longitude} latitude={locationData.pickup.coords.latitude} anchor="bottom"><CustomOrangeMarker /></Marker>
            )}
            {locationData.drop?.coords && (
                <Marker longitude={locationData.drop.coords.longitude} latitude={locationData.drop.coords.latitude} anchor="bottom">
                    <div className="bg-slate-900 p-2 rounded-xl border-2 border-white shadow-2xl relative">
                        <MapPin size={20} className="text-white" /><span className="absolute -top-1 -right-1 flex h-3 w-3"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span><span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span></span>
                    </div>
                </Marker>
            )}
            {confirmedRide?.driver?.location?.coordinates && (
              <Marker longitude={confirmedRide.driver.location.coordinates[0]} latitude={confirmedRide.driver.location.coordinates[1]}><CaptainBikeMarker /></Marker>
            )}
          </Map>
        ) : (
          <div className="w-full h-full bg-gradient-to-b from-[#b2b5bd] to-[#9ca3af] flex flex-col items-center pt-12 px-6">
            <div className="flex items-center gap-2 mb-10">
              <h1 className="text-4xl font-black italic text-[#0f172a] uppercase tracking-tighter">Find <span className="text-[#ff5c26]">Travel</span></h1>
              <Sparkles className="text-[#ff5c26]/60" size={28} />
            </div>
          </div>
        )}
      </div>

      {/* Main Drawer */}
      <motion.div animate={step === 1 ? "expanded" : isMinimized ? "minimized" : "expanded"} variants={drawerVariants} className="absolute bottom-0 left-0 right-0 z-30 bg-white/70 backdrop-blur-3xl rounded-t-[3.5rem] shadow-[0_-20px_60px_rgba(0,0,0,0.2)] border-t border-white/40">
        <div onClick={() => { if (step === 1) return; setIsMinimized(prev => !prev); }} className="w-full py-5 flex flex-col items-center cursor-pointer">
          <div className="w-12 h-1.5 bg-slate-300 rounded-full shadow-inner" />
          {isMinimized && (
            <div className="mt-2 flex items-center gap-3">
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest italic leading-none">Operation Active</span>
              <div className="h-1 w-1 rounded-full bg-orange-400" />
              <span className="text-[10px] font-black text-slate-800 uppercase tracking-widest leading-none">{routeInfo.distance} KM Target</span>
            </div>
          )}
        </div>

        <div className="max-w-xl mx-auto px-6 pb-54 max-h-[85vh] overflow-y-auto no-scrollbar">
          <AnimatePresence mode="wait">
            {/* STEP 1: Search */}
            {step === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6">
                <div className="flex items-center justify-between mt-4">
                  <h2 className="text-3xl font-black italic text-slate-900 tracking-tighter uppercase leading-none">Search <span className="text-orange-600">Location</span></h2>
                  <Sparkles className="text-orange-500 animate-pulse" size={24} />
                </div>
                <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar px-1">
                  {savedPlaces.map((loc) => (
                    <button key={loc._id} onClick={() => handleQuickSelect(loc)} className="flex flex-col items-center min-w-[85px] group">
                      <div className="w-16 h-16 bg-white/50 border-2 border-white rounded-[1.5rem] flex items-center justify-center shadow-sm active:scale-90 transition-all text-slate-700">
                        {loc.type === 'home' ? <Home size={24} /> : loc.type === 'work' ? <Briefcase size={24} /> : <Heart size={24} />}
                      </div>
                      <span className="text-[10px] font-black text-slate-400 mt-2 uppercase tracking-widest">{loc.label}</span>
                    </button>
                  ))}
                </div>
                <LocationPicker onLocationSelect={(t, d) => setLocationData(prev => ({ ...prev, [t]: d }))} locationData={locationData} hideMap={true} />
                {locationData.pickup && locationData.drop && (
                  <button onClick={getRouteAndEstimate} disabled={loading} className="w-full bg-[#0f172a] text-white py-8 rounded-[2.5rem] font-black uppercase tracking-widest text-sm shadow-2xl flex items-center justify-center gap-4 active:scale-95 transition-all">
                    {loading ? <Loader2 className="animate-spin" /> : "Check Prices"} <ArrowRight size={20} />
                  </button>
                )}
              </motion.div>
            )}

            {/* STEP 2: Vehicle */}
            {step === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} className="space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <button onClick={() => setStep(1)} className="p-3 bg-white border border-slate-100 rounded-2xl shadow-sm"><ChevronLeft size={20} /></button>
                    <h3 className="font-black text-xl italic uppercase text-slate-900 tracking-tighter">Choose Ride</h3>
                  </div>
                  <div className="bg-slate-900 text-white px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest">{routeInfo.distance} KM</div>
                </div>
                <motion.div onClick={() => setIsPromoOpen(true)} whileTap={{ scale: 0.98 }} className="p-4 bg-orange-50 border-2 border-orange-200 rounded-[1.5rem] flex items-center justify-between cursor-pointer group shadow-sm">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-orange-600 rounded-2xl flex items-center justify-center text-white shadow-lg"><Gift size={20} /></div>
                    <div>
                      <p className="text-[10px] font-black text-orange-900 uppercase tracking-widest leading-none">{appliedOffer ? `ACTIVE: ${appliedOffer.code}` : "Apply Promo Code"}</p>
                      <p className="text-[8px] font-bold text-orange-400 uppercase mt-1 tracking-tighter">{appliedOffer ? `₹${appliedOffer.discount} Off` : "Save on this trip"}</p>
                    </div>
                  </div>
                  <ArrowRight size={16} className="text-orange-300 group-hover:translate-x-1 transition-transform" />
                </motion.div>
                <div className="grid grid-cols-1 gap-2">
                  {['Bike', 'Auto', 'Cab'].map((v) => {
                    const isAvailable = vehicleAvailability[v];
                    const originalFare = fareData[v] || 0;
                    const finalFare = appliedOffer ? Math.max(originalFare - appliedOffer.discount, 0) : originalFare;
                    return (
                      <div key={v} onClick={() => isAvailable && setSelectedVehicle(v)} className={`p-4 rounded-[2.5rem] border-2 flex items-center justify-between cursor-pointer transition-all ${!isAvailable ? "opacity-40 grayscale cursor-not-allowed bg-slate-100" : selectedVehicle === v ? "border-orange-500 bg-orange-50/50 shadow-inner" : "border-white/50 bg-white/40 shadow-sm"}`}>
                        <div className="flex items-center gap-4">
                          <div className={`p-4 rounded-2xl ${selectedVehicle === v && isAvailable ? "bg-orange-600 text-white" : "bg-slate-100"}`}>{v === 'Bike' ? <Bike size={24} /> : v === 'Auto' ? <Truck size={24} /> : <Car size={24} />}</div>
                          <div><div className="flex items-center gap-2 mb-1"><span className="font-black text-sm uppercase text-slate-800 tracking-tighter leading-none">{v}</span><div className="flex items-center gap-1 text-[11px] font-black text-slate-700"><User size={12} /><span>{VEHICLE_CAPACITY[v]}</span></div></div><p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">{isAvailable ? `${routeInfo.duration} Min Arrival` : 'No Drivers'}</p></div>
                        </div>
                        <div className="text-right pr-2">
                          {isAvailable && appliedOffer && <p className="text-[10px] font-black text-slate-300 line-through leading-none mb-1">₹{originalFare}</p>}
                          <p className={`text-2xl font-black italic ${isAvailable ? 'text-slate-900' : 'text-slate-400'}`}>{isAvailable ? `₹${finalFare}` : '--'}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <button onClick={handleBookRide} disabled={loading || !vehicleAvailability[selectedVehicle]} className="w-full bg-slate-900 text-white py-6 rounded-[2.5rem] font-black uppercase tracking-[0.2em] text-xs shadow-2xl flex items-center justify-center gap-3 active:scale-95 transition-all disabled:bg-slate-400">
                  {loading ? <Loader2 className="animate-spin" /> : `Book ${selectedVehicle}`}
                </button>
              </motion.div>
            )}

            {/* STEP 3: Tracking */}
            {step === 3 && confirmedRide && (
              <motion.div key="step3" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
                {isAwaitingPayment ? (
                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white/80 backdrop-blur-3xl border-2 border-orange-100 p-8 rounded-[3.5rem] text-center shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-orange-500 animate-pulse" />
                    <div className="w-24 h-24 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner ring-4 ring-orange-50/50"><CreditCard size={44} className="text-orange-600 animate-bounce" /></div>
                    <h3 className="text-2xl font-black text-slate-900 tracking-tighter mb-2 italic uppercase leading-none">Settle Payment</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-8 leading-relaxed px-4">Trip reached target. Please pay the Captain to finalize this session.</p>
                    <div className="bg-slate-50 p-6 rounded-[2.2rem] border border-slate-100 flex justify-between items-center mb-6 shadow-inner"><span className="text-[11px] font-black uppercase text-slate-400 italic">Total Fare</span><span className="text-4xl font-black text-slate-900 italic tracking-tighter leading-none">₹{confirmedRide.fare }</span></div>
                    <div className="flex items-center justify-center gap-3 text-[10px] font-black text-orange-500 uppercase tracking-[0.2em] animate-pulse"><div className="w-2.5 h-2.5 bg-orange-500 rounded-full shadow-[0_0_12px_orange]" /> Verifying Payment Status...</div>
                  </motion.div> 
                ) : (
                  <>
                    <div className="bg-slate-900 rounded-[2.5rem] p-6 flex items-center justify-between text-white shadow-2xl relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />
                      <div className="flex items-center gap-4 relative z-10">
                        <div className="w-16 h-16 bg-slate-800 rounded-2xl overflow-hidden border-2 border-white/10 ring-2 ring-orange-500/20 shadow-xl">{confirmedRide.driver?.profilePhoto?.url ? <img src={confirmedRide.driver.profilePhoto.url} className="w-full h-full object-cover" alt="Captain" /> : <User className="m-auto mt-4 text-slate-500" size={28} />}</div>
                        <div><h4 className="font-black text-lg tracking-tighter uppercase italic leading-none mb-1.5">{confirmedRide.driver?.fullName || "Awaiting Captain..."}</h4><div className="flex items-center gap-2"><span className="bg-orange-600 text-white px-2 py-0.5 rounded text-[10px] font-black shadow-lg uppercase tracking-tight leading-none">{confirmedRide.driver?.vehicle?.plateNumber || "Wait"}</span><div className="flex items-center text-amber-400 italic font-black text-[10px]"><Star size={10} fill="currentColor" className="mr-0.5" /> 4.9</div></div></div>
                      </div>
                      {confirmedRide.driver && <a href={`tel:${confirmedRide.driver.phone}`} className="p-4 bg-white/10 rounded-[1.5rem] active:scale-90 transition-all relative z-10 shadow-inner"><Phone size={22} className="text-orange-500" /></a>}
                    </div>
                    <div className="flex justify-between items-center bg-white/40 backdrop-blur-md rounded-2xl px-5 py-4 border border-white/50 shadow-sm"><div className="flex items-center gap-2"><Navigation size={14} className="text-slate-600 rotate-45" /><span className="text-[11px] font-black text-slate-700 uppercase tracking-widest italic">{routeInfo.distance} KM</span></div><div className="w-[1px] h-5 bg-slate-200" /><div className="flex items-center gap-2"><Clock size={14} className="text-slate-600" /><span className="text-[11px] font-black text-slate-700 uppercase tracking-widest italic">{routeInfo.duration} MIN</span></div></div>
                    <div className="grid grid-cols-2 gap-4"><div className="bg-white/40 backdrop-blur-md rounded-[3rem] p-6 text-center border-2 border-white/50 shadow-sm group overflow-hidden relative"><p className="text-[8px] font-black uppercase text-slate-400 mb-1 tracking-widest">OTP</p><h3 className="text-4xl font-black text-slate-900 tracking-tighter italic">{confirmedRide.otp}</h3></div><div className="bg-orange-50/60 backdrop-blur-md rounded-[3rem] p-6 text-center border-2 border-orange-100 shadow-sm relative overflow-hidden group"><p className="text-[8px] font-black uppercase text-orange-600 mb-1 tracking-widest">Fare</p><h3 className="text-4xl font-black text-orange-600 tracking-tighter italic">₹{confirmedRide.fare}</h3></div></div>
                    <div className="flex gap-3 pt-2">
                      <div className="flex-1 bg-slate-900 rounded-[1.8rem] p-5 flex items-center justify-between text-white shadow-2xl transition-all"><div className="flex items-center gap-3"><div className={`w-2.5 h-2.5 rounded-full animate-pulse ${confirmedRide.status === 'accepted' ? 'bg-amber-400' : confirmedRide.status === 'ongoing' ? 'bg-emerald-500' : 'bg-slate-500'}`} /><p className="text-[10px] font-black uppercase tracking-[0.2em] italic">{confirmedRide.status}</p></div><ShieldCheck className="text-orange-500" size={24} /></div>
                      {confirmedRide.status !== 'completed' && confirmedRide.status !== 'cancelled' && (
                        <button onClick={initiateCancel} disabled={loading} className="p-5 bg-rose-50 text-rose-500 rounded-[1.8rem] border-2 border-rose-100 shadow-sm active:scale-95 transition-all hover:bg-rose-100">
                           {loading ? <Loader2 className="animate-spin" /> : <X size={24} />}
                        </button>
                      )}
                    </div>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
      
      {/* --- CUSTOM CANCELLATION MODAL (SHEET) --- */}
      <AnimatePresence>
        {showCancelModal && (
          <div className="fixed inset-0 z-[60] flex items-end justify-center">
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowCancelModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            
            {/* Modal Content */}
            <motion.div 
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="relative w-full max-w-lg bg-white rounded-t-[2.5rem] shadow-[0_-10px_40px_rgba(0,0,0,0.3)] p-6 pb-10"
            >
              <div className="flex justify-center mb-6">
                <div className="w-12 h-1.5 bg-slate-200 rounded-full" />
              </div>

              {!penaltyData ? (
                /* STEP 1: Reason Input */
                <>
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-2xl font-black text-slate-900 uppercase italic tracking-tighter">Cancel <span className="text-rose-500">Ride?</span></h3>
                    <button onClick={() => setShowCancelModal(false)} className="p-2 bg-slate-100 rounded-full hover:bg-slate-200"><X size={20} className="text-slate-600"/></button>
                  </div>
                  
                  <div className="mb-6 space-y-3">
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Select a reason</p>
                    <div className="flex flex-wrap gap-2">
                      {["Plans Changed", "Driver too far", "Found cheaper ride", "Wait time too long"].map((r) => (
                        <button key={r} onClick={() => setCancelReason(r)} className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${cancelReason === r ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'}`}>
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mb-6">
                    <textarea 
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="Or type your specific reason here..."
                      className="w-full h-28 bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 text-sm font-medium focus:outline-none focus:border-slate-900 focus:bg-white resize-none"
                    />
                  </div>

                  <div className="flex items-center gap-3 p-4 bg-orange-50 rounded-2xl border border-orange-100 mb-6">
                    <AlertTriangle className="text-orange-500 shrink-0" size={20} />
                    <p className="text-[10px] text-orange-800 font-bold leading-tight">Cancellation fee may apply if the captain has already travelled a significant distance.</p>
                  </div>

                  <button 
                    onClick={confirmCancellation}
                    disabled={loading || !cancelReason}
                    className="w-full bg-rose-500 text-white py-5 rounded-3xl font-black uppercase tracking-widest text-sm shadow-xl shadow-rose-200 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? <Loader2 className="animate-spin" /> : "Confirm Cancellation"}
                  </button>
                </>
              ) : (
                /* STEP 2: Penalty Payment (If required) */
                <div className="text-center">
                  <div className="w-20 h-20 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-white shadow-xl">
                    <AlertCircle size={40} className="text-rose-600" />
                  </div>
                  <h3 className="text-2xl font-black text-slate-900 uppercase italic tracking-tighter mb-2">Fee Required</h3>
                  <p className="text-sm text-slate-500 mb-8 px-4">Late cancellation caused a loss to the captain. Please settle the fee to proceed.</p>
                  
                  <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200 flex justify-between items-center mb-8 mx-2">
                    <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Penalty Amount</span>
                    <span className="text-3xl font-black text-rose-600 italic">₹{penaltyData.amount}</span>
                  </div>

                  <div className="flex gap-3">
                    <button onClick={() => setShowCancelModal(false)} className="flex-1 py-4 rounded-3xl font-bold text-slate-500 hover:bg-slate-100 transition-colors">Go Back</button>
                    <button 
                      onClick={handlePenaltyPayment}
                      className="flex-[2] bg-slate-900 text-white py-4 rounded-3xl font-black uppercase tracking-widest text-xs shadow-xl active:scale-95 transition-all flex items-center justify-center gap-2"
                    >
                      Pay & Cancel <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <PromoSheet isOpen={isPromoOpen} onClose={() => setIsPromoOpen(false)} currentFare={fareData[selectedVehicle] || 0} city={locationData.pickup?.city} onApply={(data) => setAppliedOffer(data)} />
    </div>
  );
}; 

export default BookRide;