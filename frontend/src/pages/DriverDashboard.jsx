import React, { useState, useEffect, useContext, useCallback, useRef } from "react";
import { AppContext } from "../context/AppContext";
import { motion, AnimatePresence } from "framer-motion";
import Map, { Marker, Source, Layer } from "react-map-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { useNavigate } from "react-router-dom";
import {
  MapPin, Navigation, CheckCircle, Phone,
  ShieldCheck, Loader2, Zap, BellRing, X,
  AlertTriangle, LogOut, Milestone, IndianRupee,
  Package, Box, Info, User, Smartphone, Clock, Shield, Compass, Target, Timer
} from "lucide-react";
import toast from "react-hot-toast";
import assets from "../assets/assets";

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;

const DriverDashboard = () => {
  const { authAxios, driver, logout, isAuthLoading } = useContext(AppContext);
  const navigate = useNavigate();
  const mapRef = useRef();

  // --- UI & DATA STATES ---
  const [availableRides, setAvailableRides] = useState([]);
  const [skippedRides, setSkippedRides] = useState([]);
  const [activeRide, setActiveRide] = useState(null);
  const [otpInput, setOtpInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(true);
  const [isAudioUnlocked, setIsAudioUnlocked] = useState(false);
  const [sessionConflict, setSessionConflict] = useState(false);
  
  // --- CANCELLATION & WAIT STATES ---
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [waitSeconds, setWaitSeconds] = useState(0);

  // --- LIVE NAVIGATION & GPS STATES ---
  const [driverCoords, setDriverCoords] = useState(null);
  const [gpsError, setGpsError] = useState(false); 
  const [routeData, setRouteData] = useState(null);
  const [viewState, setViewState] = useState({
    longitude: 77.5946,
    latitude: 12.9716,
    zoom: 14,
    pitch: 50, 
    bearing: 0
  });

  const CANCEL_REASONS = [
    "Rider No-Show (5min wait)",
    "Rider Not Responding",
    "Wrong Pickup Address",
    "Too Many Passengers",
    "Heavy Luggage",
    "Safety Concern",
    "Rider Requested to Cancel",
    "Inaccessible Route",
    "Vehicle Issue / Breakdown",
    "Personal Emergency"
  ];

  const handleSkipRide = (rideId) => {
    setSkippedRides((prev) => (prev.includes(rideId) ? prev : [...prev, rideId]));
    toast.success("Ride skipped");
  };

  const handleLogout = () => {
    if (logout) logout("driver");
    toast.success("All sessions cleared. Please login again.");
    navigate("/driverR");
  };

  const audioRef = useRef(new Audio(assets.sound));
  const prevRidesCount = useRef(0);

  // --- 🛰️ GEOLOCATION TRACKER ---
  useEffect(() => {
    if (!navigator.geolocation) {
        toast.error("GPS not supported on this device");
        return;
    }

    const triggerNativeGPS = () => {
        if (window.AndroidInterface && window.AndroidInterface.requestGPS) {
            window.AndroidInterface.requestGPS();
        }
    };

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsError(false);
        const { longitude, latitude, heading } = pos.coords;
        const newCoords = { longitude, latitude };
        setDriverCoords(newCoords);

        if (activeRide) {
          setViewState(prev => ({
            ...prev,
            longitude,
            latitude,
            bearing: heading || prev.bearing,
            zoom: 17, 
            pitch: 60
          }));
        }
      },
      (err) => {
        setGpsError(true);
        if (err.code === 2 || err.code === 1) {
            triggerNativeGPS();
            toast.error("Enable Location Services", { id: "gps-status" });
        }
      },
      { enableHighAccuracy: true, distanceFilter: 5, timeout: 10000, maximumAge: 0 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [activeRide]);

  // --- ⏱️ WAIT TIMER LOGIC ---
  useEffect(() => {
    let interval;
    if (activeRide?.status === "arrived" && activeRide?.arrivedAt) {
      interval = setInterval(() => {
        const diff = Math.floor((Date.now() - new Date(activeRide.arrivedAt).getTime()) / 1000);
        setWaitSeconds(diff);
      }, 1000);
    } else {
      setWaitSeconds(0);
    }
    return () => clearInterval(interval);
  }, [activeRide]);

  // --- 🛣️ DYNAMIC ROUTE GENERATOR ---
  const fetchRoute = useCallback(async (start, end) => {
    try {
      const query = await fetch(
        `https://api.mapbox.com/directions/v5/mapbox/driving/${start.longitude},${start.latitude};${end.longitude},${end.latitude}?geometries=geojson&access_token=${MAPBOX_TOKEN}`
      );
      const json = await query.json();
      if (json.routes && json.routes[0]) {
        setRouteData(json.routes[0].geometry);
      }
    } catch (e) { console.error("Route Fetch Error", e); }
  }, []);

  useEffect(() => {
    if (activeRide && driverCoords) {
      const destination = ["accepted", "arrived"].includes(activeRide.status)
        ? { longitude: activeRide.pickup.location.coordinates[0], latitude: activeRide.pickup.location.coordinates[1] }
        : { longitude: activeRide.drop.location.coordinates[0], latitude: activeRide.drop.location.coordinates[1] };

      fetchRoute(driverCoords, destination);
    }
  }, [activeRide, driverCoords, fetchRoute]);

  const checkSessionSecurity = useCallback(async () => {
    try {
      const res = await authAxios.get("/driver/check-session");
      if (res.data.conflict) setSessionConflict(true);
    } catch (err) { console.error("Session check failed"); }
  }, [authAxios]);

  useEffect(() => {
    const sessionInterval = setInterval(checkSessionSecurity, 10000);
    return () => clearInterval(sessionInterval);
  }, [checkSessionSecurity]);

  const triggerAlert = useCallback(() => {
    if (!driver?.isOnline || activeRide || !isAudioUnlocked) return;
    audioRef.current.currentTime = 0;
    audioRef.current.play().catch(() => { });
    if (window.AndroidInterface && typeof window.AndroidInterface.playRideAlertSound === 'function') {
      window.AndroidInterface.playRideAlertSound();
    }
    if ("vibrate" in navigator) navigator.vibrate([200, 100, 200, 100, 500]);
  }, [driver, activeRide, isAudioUnlocked]);

  const unlockAudioAndStart = () => {
    audioRef.current.play().then(() => {
      audioRef.current.pause();
      setIsAudioUnlocked(true);
      toast.success("Haptics Activated", { icon: '⚡' });
    });
  };

  const checkExistingRide = useCallback(async () => {
    try {
      const res = await authAxios.get("/ride/current-active-driver");
      if (res.data.success && res.data.ride) {
        if (res.data.ride.status === "completed" && res.data.ride.paymentStatus === "pending") {
          navigate("/payment-summary", { state: { ride: res.data.ride } });
          return;
        }
        setActiveRide(res.data.ride);
      }
    } catch (err) { console.error("Sync Error"); }
    finally { setIsSyncing(false); }
  }, [authAxios, navigate]);

  useEffect(() => { if (driver) checkExistingRide(); }, [driver, checkExistingRide]);
  
  useEffect(() => {
    if (driver?.isOnline) setIsAudioUnlocked(true);
    else setIsAudioUnlocked(false);
  }, [driver?.isOnline]);

  const fetchRides = useCallback(async () => {
    if (activeRide || sessionConflict) return;
    try {
      const city = driver?.currentAddress || "";
      const res = await authAxios.get(`/ride/available?city=${encodeURIComponent(city)}`);
      if (res.data.success) {
        const ridesToShow = res.data.rides.filter(r => !skippedRides.includes(r._id));
        if (ridesToShow.length > prevRidesCount.current) triggerAlert();
        setAvailableRides(ridesToShow);
        prevRidesCount.current = ridesToShow.length;
      }
    } catch (err) { console.log("Polling..."); }
  }, [driver, activeRide, authAxios, triggerAlert, skippedRides, sessionConflict]);

  useEffect(() => {
    const interval = setInterval(fetchRides, 3000);
    return () => clearInterval(interval);
  }, [fetchRides]);

  // --- ACTIONS ---
  const handleAcceptRide = async (rideId) => {
    setLoading(true);
    try {
      const res = await authAxios.post("/ride/accept", { rideId });
      if (res.data.success) {
        setActiveRide(res.data.ride);
        toast.success("Assignment Confirmed!");
      } else { toast.error(res.data.message || "Ride expired"); }
    } catch (e) { toast.error("Connection Error"); }
    finally { setLoading(false); }
  };

  const handleArrived = async () => {
    setLoading(true);
    try {
      const res = await authAxios.post("/ride/arrived", { rideId: activeRide._id });
      if (res.data.success) {
        setActiveRide(res.data.ride);
        toast.success("Rider Notified!");
      }
    } catch (e) { toast.error("Update Failed"); }
    finally { setLoading(false); }
  };

  const handleCallUser = async () => {
    try {
      await authAxios.post("/driver/log-call", { rideId: activeRide._id });
      window.location.href = `tel:${activeRide.user?.phone}`;
    } catch (e) { window.location.href = `tel:${activeRide.user?.phone}`; }
  };

  const handleDriverCancel = async (reason) => {
    if (!driverCoords) return toast.error("GPS required for cancellation proof");
    setLoading(true);
    try {
      const res = await authAxios.post("/driver/driver-cancel", {
        rideId: activeRide._id,
        reason,
        lat: driverCoords.latitude,
        lng: driverCoords.longitude
      });
      if (res.data.success) {
        setActiveRide(null);
        setShowCancelModal(false);
        toast.success(res.data.message);
      }
    } catch (e) {
      toast.error(e.response?.data?.message || "Cancellation Denied");
    } finally { setLoading(false); }
  };

  if (isSyncing) return (
    <div className="h-screen bg-white flex flex-col items-center justify-center gap-4">
      <Loader2 className="animate-spin text-blue-600" size={40} />
      <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest animate-pulse">Establishing Secure Uplink...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans overflow-x-hidden">

      {/* --- CANCELLATION MODAL --- */}
      <AnimatePresence>
        {showCancelModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[150] bg-slate-900/80 backdrop-blur-md flex items-end justify-center">
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} className="bg-white w-full rounded-t-[3rem] p-8 pb-12 max-h-[85vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-black italic uppercase">Cancel Reason</h2>
                <button onClick={() => setShowCancelModal(false)} className="p-2 bg-slate-100 rounded-full"><X size={20}/></button>
              </div>
              <div className="space-y-3">
                {CANCEL_REASONS.map((reason) => (
                  <button 
                    key={reason} 
                    onClick={() => handleDriverCancel(reason)}
                    className="w-full text-left p-5 rounded-2xl bg-slate-50 hover:bg-slate-100 font-bold text-sm flex justify-between items-center"
                  >
                    {reason}
                    <Zap size={14} className="text-slate-300"/>
                  </button>
                ))}
              </div>
              {activeRide?.status === "ongoing" && (
                <div className="mt-6 p-4 bg-red-50 rounded-2xl border border-red-100 flex gap-3">
                  <AlertTriangle className="text-red-500 shrink-0" size={20}/>
                  <p className="text-[10px] font-bold text-red-600 leading-relaxed uppercase">Attention: Cancelling an ongoing ride incurs a ₹50 critical penalty.</p>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {gpsError && !driverCoords && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[120] bg-white flex flex-col items-center justify-center p-8 text-center">
                <div className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center mb-6"><Compass className="text-red-500 animate-bounce" size={48} /></div>
                <h2 className="text-2xl font-black uppercase italic text-slate-800 tracking-tighter">Signal Lost</h2>
                <p className="text-slate-500 my-4 text-sm leading-relaxed">We cannot track your location. Please turn on high-accuracy GPS hardware.</p>
                <button onClick={() => window.AndroidInterface?.requestGPS()} className="bg-slate-900 text-white px-10 py-5 rounded-[2rem] font-black uppercase text-xs tracking-widest flex items-center gap-3 active:scale-95 shadow-2xl shadow-slate-200">
                    <Target size={18} /> Enable Hardware GPS
                </button>
            </motion.div>
        )}
      </AnimatePresence>

      {/* --- SESSION CONFLICT MODAL --- */}
      <AnimatePresence>
        {sessionConflict && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-6">
            <div className="bg-white p-10 rounded-[3rem] w-full max-w-sm text-center shadow-2xl">
              <AlertTriangle className="text-red-500 mx-auto mb-6" size={50} />
              <h2 className="text-2xl font-black italic uppercase text-slate-800">Security Alert</h2>
              <p className="text-slate-500 text-sm my-4">This account is active on another device.</p>
              <button onClick={handleLogout} className="w-full bg-red-600 text-white py-5 rounded-[2rem] font-black uppercase text-xs active:scale-95">
                <LogOut size={18} /> Logout All Devices
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!activeRide ? (
        <div className="p-6 pb-24 h-full overflow-y-auto">
          <header className="flex justify-between items-center mb-8 pt-4">
            <div>
              <h1 className="text-3xl font-black italic tracking-tighter uppercase text-slate-800">Captain <span className="text-blue-600">Terminal</span></h1>
              <div className="flex items-center gap-1.5 mt-1">
                <div className={`w-2 h-2 rounded-full ${driver?.isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{driver?.isOnline ? 'Network Online' : 'System Offline'}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <div className="bg-white/80 backdrop-blur-md px-5 py-2.5 rounded-2xl border border-white shadow-sm">
                <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest flex items-center gap-1"><IndianRupee size={10} /> {driver?.walletBalance || 0}</p>
              </div>
              {!isAudioUnlocked && (
                <button onClick={unlockAudioAndStart} className="bg-amber-400 text-white p-3 rounded-2xl shadow-lg active:scale-90"><BellRing size={20} /></button>
              )}
            </div>
          </header>

          <div className="bg-white/40 backdrop-blur-2xl border border-white rounded-[3rem] p-12 text-center mb-10 shadow-sm relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent animate-pulse" />
            <motion.div animate={{ scale: [1, 1.2, 1], rotate: [0, 10, -10, 0] }} transition={{ duration: 4, repeat: Infinity }} className="relative z-10">
              <Zap className="text-blue-600 mx-auto mb-4" size={40} />
            </motion.div>
            <h2 className="text-xl font-black uppercase italic tracking-tight text-slate-800">Live Radar</h2>
            <p className="text-[9px] text-blue-500 font-black uppercase mt-2 tracking-[0.4em] italic text-center">Scanning active zones...</p>
          </div>

          <div className="space-y-6">
            <AnimatePresence mode="popLayout">
              {availableRides.map((ride) => (
                <motion.div key={ride._id} layout initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-white/80 backdrop-blur-xl border border-white rounded-[2.8rem] p-8 shadow-sm relative overflow-hidden">
                  <div className="flex justify-between items-start mb-6">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-[9px] font-black px-4 py-1.5 rounded-full border uppercase tracking-widest ${ride.isParcel ? 'bg-amber-100 text-amber-600 border-amber-200' : 'bg-blue-50 text-blue-600 border-blue-100'}`}>
                          {ride.isParcel ? '📦 PARCEL' : `🚕 ${ride.vehicleType}`}
                        </span>
                      </div>
                      <h3 className="text-5xl font-black text-slate-900 tracking-tighter italic">₹{ride.fare}</h3>
                    </div>
                    <button onClick={() => handleSkipRide(ride._id)} className="bg-slate-50 p-4 rounded-[1.5rem] text-slate-300 active:scale-75"><X size={20} /></button>
                  </div>
                  <div className="bg-slate-50/50 p-6 rounded-[2rem] border border-slate-100 mb-6 relative">
                    <div className="absolute left-[36px] top-12 bottom-12 w-0.5 border-l-2 border-dashed border-slate-200" />
                    <div className="space-y-8">
                      <div className="flex gap-5 items-start relative z-10">
                        <div className="p-3 bg-white rounded-2xl shadow-sm border border-slate-50"><MapPin size={16} className="text-emerald-500" /></div>
                        <div className="flex-1">
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Pickup Location</p>
                          <p className="text-xs font-bold text-slate-700 line-clamp-1 italic">{ride.pickup.address}</p>
                        </div>
                      </div>
                      <div className="flex gap-5 items-start relative z-10">
                        <div className="p-3 bg-white rounded-2xl shadow-sm border border-slate-50"><Navigation size={16} className="text-blue-500" /></div>
                        <div className="flex-1">
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Drop Point</p>
                          <p className="text-xs font-bold text-slate-700 line-clamp-1 italic">{ride.drop.address}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  <button onClick={() => handleAcceptRide(ride._id)} className={`w-full py-6 rounded-[2rem] font-black uppercase text-xs active:scale-95 transition-all shadow-xl flex items-center justify-center gap-3 ${ride.isParcel ? 'bg-amber-500 text-white shadow-amber-200' : 'bg-slate-900 text-white shadow-slate-200'}`}>
                    {loading ? <Loader2 className="animate-spin" /> : ride.isParcel ? <><Package size={18} /> Accept Delivery</> : <><Zap size={18} /> Accept Request</>}
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
            {availableRides.length === 0 && (
              <div className="py-24 text-center">
                <div className="w-16 h-16 border-4 border-slate-100 border-t-blue-500 rounded-full animate-spin mx-auto mb-6" />
                <p className="text-[10px] font-black uppercase tracking-[0.5em] text-slate-300 italic text-center">Waiting for signal...</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* --- NAVIGATION MODE --- */
        <div className="relative h-screen w-full bg-slate-100 overflow-hidden">
          <Map {...viewState} onMove={evt => setViewState(evt.viewState)} ref={mapRef} mapboxAccessToken={MAPBOX_TOKEN} mapStyle="mapbox://styles/mapbox/navigation-day-v1" style={{ width: "100%", height: "100%" }}>
            {routeData && (
              <Source id="routeSource" type="geojson" data={{ type: 'Feature', geometry: routeData }}>
                <Layer id="routeLayer" type="line" layout={{ "line-join": "round", "line-cap": "round" }} paint={{ "line-color": "#3b82f6", "line-width": 6, "line-blur": 0.5 }} />
                <Layer id="routeGlow" type="line" paint={{ "line-color": "#3b82f6", "line-width": 14, "line-opacity": 0.15 }} />
              </Source>
            )}
            <Marker longitude={["accepted", "arrived"].includes(activeRide.status) ? activeRide.pickup.location.coordinates[0] : activeRide.drop.location.coordinates[0]} latitude={["accepted", "arrived"].includes(activeRide.status) ? activeRide.pickup.location.coordinates[1] : activeRide.drop.location.coordinates[1]}>
              <div className="relative flex items-center justify-center">
                <div className="absolute w-14 h-14 bg-blue-500/20 rounded-full animate-ping" />
                <div className="relative p-3.5 bg-white rounded-2xl shadow-2xl border-2 border-blue-500">
                  {["accepted", "arrived"].includes(activeRide.status) ? <Box size={22} className="text-blue-600" /> : <Target size={22} className="text-red-500" />}
                </div>
              </div>
            </Marker>
            {driverCoords && (
              <Marker longitude={driverCoords.longitude} latitude={driverCoords.latitude}>
                <div className="relative flex items-center justify-center">
                  <div className="absolute w-20 h-20 bg-blue-400/20 rounded-full animate-pulse" />
                  <div className="bg-white p-1 rounded-full shadow-2xl border-2 border-white">
                    <div className="bg-blue-600 p-2.5 rounded-full text-white" style={{ transform: `rotate(${viewState.bearing}deg)` }}><Navigation size={20} fill="currentColor" /></div>
                  </div>
                </div>
              </Marker>
            )}
          </Map>

          <div className="absolute top-8 left-6 right-6">
            <div className="bg-white/90 backdrop-blur-2xl p-5 rounded-[2rem] shadow-2xl border border-white flex items-center gap-4 max-w-sm mx-auto">
              <div className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center text-blue-400 shadow-lg"><Compass className="animate-spin" style={{ animationDuration: '4s' }} /></div>
              <div className="flex-1 overflow-hidden">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Navigation Active</p>
                <p className="text-xs font-black italic truncate text-slate-800">
                  {["accepted", "arrived"].includes(activeRide.status) ? activeRide.pickup.address : activeRide.drop.address}
                </p>
              </div>
              <button onClick={() => setShowCancelModal(true)} className="p-3 bg-red-50 text-red-500 rounded-xl"><X size={18}/></button>
            </div>
          </div>

          <div className="absolute bottom-0 left-0 w-full p-6 bg-gradient-to-t from-slate-900/40 to-transparent">
            <motion.div initial={{ y: 150 }} animate={{ y: 0 }} className="bg-white/95 backdrop-blur-3xl border border-white rounded-[3.5rem] p-8 shadow-2xl">
              <div className="flex items-center gap-5 mb-8">
                <div className="relative">
                  <div className="w-16 h-16 bg-slate-100 rounded-3xl flex items-center justify-center text-blue-600">
                    {activeRide.isParcel ? <Package size={32} /> : <User size={32} />}
                  </div>
                  {activeRide.status === "arrived" && (
                    <div className="absolute -top-2 -right-2 bg-blue-600 text-white p-1.5 rounded-full shadow-lg"><Clock size={12}/></div>
                  )}
                </div>
                <div className="flex-1 overflow-hidden">
                  <h4 className="text-xl font-black italic tracking-tight truncate">{activeRide.user?.fullName || 'Client'}</h4>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                    {activeRide.status === 'accepted' ? 'Driving to Pickup' : activeRide.status === 'arrived' ? 'Waiting at Location' : 'Heading to Drop'}
                  </p>
                  
                  {/* WAIT TIMER UI */}
                  {activeRide.status === "arrived" && (
                    <div className="flex items-center gap-2 mt-2">
                      <div className="flex-1 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                        <motion.div 
                          className={`h-full ${waitSeconds >= 300 ? 'bg-emerald-500' : 'bg-blue-500'}`} 
                          initial={{ width: 0 }} 
                          animate={{ width: `${Math.min((waitSeconds / 300) * 100, 100)}%` }} 
                        />
                      </div>
                      <span className={`text-[9px] font-black ${waitSeconds >= 300 ? 'text-emerald-500' : 'text-slate-400'}`}>
                        {Math.floor(waitSeconds / 60)}:{(waitSeconds % 60).toString().padStart(2, '0')}
                      </span>
                    </div>
                  )}
                </div>
                <button onClick={handleCallUser} className="p-5 bg-emerald-500 text-white rounded-[1.8rem] shadow-xl shadow-emerald-100"><Phone size={24} /></button>
              </div>

              {activeRide.status === "accepted" ? (
                <button onClick={handleArrived} className="w-full bg-slate-900 text-white py-6 rounded-[2rem] font-black uppercase text-xs tracking-widest flex items-center justify-center gap-3 active:scale-95 transition-all">
                  {loading ? <Loader2 className="animate-spin"/> : <><MapPin size={20}/> I Have Arrived</>}
                </button>
              ) : activeRide.status === "arrived" ? (
                <div className="space-y-6">
                  <div className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100 shadow-inner">
                    <p className="text-[10px] font-black uppercase text-slate-400 text-center tracking-widest mb-2">Enter OTP to Start</p>
                    <input type="tel" maxLength={4} placeholder="••••" value={otpInput} onChange={(e) => setOtpInput(e.target.value)} className="bg-transparent font-black text-6xl tracking-[0.3em] outline-none text-blue-600 placeholder:text-slate-100 w-full text-center" />
                  </div>
                  <button onClick={async () => {
                      try {
                        const res = await authAxios.post("/ride/start-trip", { rideId: activeRide._id, otp: otpInput });
                        if (res.data.success) setActiveRide(res.data.ride);
                      } catch (e) { toast.error("Invalid OTP"); }
                    }} className="w-full bg-blue-600 text-white py-6 rounded-[2rem] font-black uppercase text-xs tracking-widest shadow-2xl active:scale-95">
                    Start Ride
                  </button>
                </div>
              ) : (
                <button onClick={async () => {
                    try {
                      const res = await authAxios.post("/ride/complete-trip", { rideId: activeRide._id });
                      if (res.data.success) navigate("/payment-summary", { state: { ride: res.data.ride } });
                    } catch (err) { toast.error("Completion Failed"); }
                  }} className="w-full bg-slate-900 text-white py-6 rounded-[2rem] font-black uppercase text-xs tracking-widest shadow-2xl flex items-center justify-center gap-3 active:scale-95">
                  <CheckCircle size={24} className="text-emerald-400" /> Complete Ride
                </button>
              )}
            </motion.div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DriverDashboard;