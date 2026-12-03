import React, { useState, useEffect, useContext, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Map, { Marker, Source, Layer } from "react-map-gl";
import 'mapbox-gl/dist/mapbox-gl.css';
import {
  ArrowRight, ShieldCheck, Bike, Truck, Car,
  User, Phone, Navigation, Loader2,
  ChevronLeft, Target, X, Star,
  MapPin, Clock, Home, Briefcase, Heart, Sparkles, Gift, Package, QrCode, Trash2, Smartphone, FileText, Utensils, Zap, MapPinned, CheckCircle2, TicketPercent, ShieldAlert, AlertTriangle, CreditCard, RefreshCcw, AlertCircle
} from "lucide-react";
import { AppContext } from "../context/AppContext";
import LocationPicker from "./LocationPicker";
import PromoSheet from "./PromoSheet"; 
import toast from "react-hot-toast";
  
const MAPBOX_TOKEN =import.meta.env.VITE_MAPBOX_TOKEN;

const drawerVariants = {
  expanded: { y: 0, opacity: 1, transition: { type: "spring", damping: 25, stiffness: 200 } },
  minimized: { y: "72%", opacity: 1, transition: { type: "spring", damping: 25, stiffness: 200 } }
};

const BookParcel = () => {
  const { authAxios, isAuthLoading, userData } = useContext(AppContext);
  const navigate = useNavigate();
  const mapRef = useRef();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [locationData, setLocationData] = useState({ pickup: null, drop: null });
  const [userLivePos, setUserLivePos] = useState(null);
  const [routeInfo, setRouteInfo] = useState({ polyline: null, distance: 0, duration: 0 });
  const [parcelDetails, setParcelDetails] = useState({ category: "Food", receiverName: "", receiverPhone: "" });
  const [selectedVehicle, setSelectedVehicle] = useState("Bike");
  const [fareData, setFareData] = useState({});
  const [vehicleAvailability, setVehicleAvailability] = useState({ Bike: false, Auto: false, Cab: false });
  const [confirmedRide, setConfirmedRide] = useState(null);
  const [viewState, setViewState] = useState({ longitude: 77.5946, latitude: 12.9716, zoom: 14, pitch: 45, bearing: 0 });
  
  // NEW: Debt Error State
  const [debtError, setDebtError] = useState(null);

  const [isPromoOpen, setIsPromoOpen] = useState(false);
  const [appliedOffer, setAppliedOffer] = useState(null);

  // NEW: Cancellation States
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [customReason, setCustomReason] = useState("");

  const cancellationReasons = [
    "Driver is not moving",
    "Changed my mind",
    "Wrong address entered",
    "Driver asked to cancel",
    "Taking too long",
    "Other"
  ];

  // 1. Initial Setup
  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const { longitude, latitude } = pos.coords;
      setUserLivePos({ longitude, latitude });
      setViewState(prev => ({ ...prev, longitude, latitude }));
    });
    if (!isAuthLoading) checkActiveSession();
  }, [isAuthLoading]);

  // 2. LIVE UPDATE LOGIC (Polling)
  useEffect(() => {
    let interval;
    const pollStatus = async () => {
      if (!confirmedRide?._id || step !== 4) return;
      try {
        const res = await authAxios.get(`/ride/status/${confirmedRide._id}`);
        if (res.data.success) {
          const updatedRide = res.data.ride;
          setConfirmedRide(updatedRide);

          if (updatedRide.status === 'completed') {
            toast.success("Mission Accomplished! ✅");
            setTimeout(() => navigate("/ride-summary", { state: { ride: updatedRide } }), 1000);
          }
        }
      } catch (err) {
        console.error("Live update failed", err);
      }
    };

    if (confirmedRide?._id && step === 4) {
      pollStatus(); 
      interval = setInterval(pollStatus, 3000); 
    }

    return () => clearInterval(interval);
  }, [confirmedRide?._id, step, authAxios, navigate]);

  const checkActiveSession = async () => {
    try {
      const res = await authAxios.get("/ride/current-active-user");
      if (res.data.success && res.data.ride?.isParcel) {
        setConfirmedRide(res.data.ride);
        setStep(4);
      }
    } catch (e) {}
  };

  const handleCancelMission = () => {
    setIsCancelModalOpen(true);
  };

  const executeCancellation = async () => {
    const finalReason = cancelReason === "Other" ? customReason : cancelReason;
    if (!finalReason) return toast.error("Please provide a reason");

    setLoading(true);
    try {
      const res = await authAxios.post("/ride/cancel", { 
        rideId: confirmedRide?._id,
        reason: finalReason 
      });
      if (res.data.success) {
        toast.error("Mission Aborted");
        setConfirmedRide(null); 
        setStep(1);
        setIsCancelModalOpen(false);
        setCancelReason("");
        setCustomReason("");
      }
    } catch (err) { 
        toast.error("Abort failed."); 
    } finally { 
        setLoading(false); 
    }
  };

  const handleToPricing = async () => {
    setLoading(true);
    setDebtError(null);
    try {
      toast("Scanning sector for online agents...", { icon: '📡' });
      
      const res = await fetch(`https://api.mapbox.com/directions/v5/mapbox/driving/${locationData.pickup.coords.longitude},${locationData.pickup.coords.latitude};${locationData.drop.coords.longitude},${locationData.drop.coords.latitude}?geometries=geojson&access_token=${MAPBOX_TOKEN}`).then(r => r.json());
      if (!res.routes || res.routes.length === 0) {
        toast.error("No route found between these points");
        setLoading(false);
        return;
      }
      const info = { polyline: { type: "Feature", geometry: res.routes[0].geometry }, distance: (res.routes[0].distance / 1000).toFixed(1), duration: Math.round(res.routes[0].duration / 60) };
      setRouteInfo(info);

      const vehicleTypes = ['Bike', 'Auto', 'Cab'];
      const estimates = await Promise.all(vehicleTypes.map(type =>
        authAxios.post("/ride/estimate", { 
          city: locationData.pickup.city, 
          vehicleType: type, 
          distanceKm: info.distance, 
          durationMin: info.duration,
          areaName: locationData.pickup.areaName 
        })
      ));

      const availCheck = await authAxios.get(`/ride/check-drivers?lat=${locationData.pickup.coords.latitude}&lng=${locationData.pickup.coords.longitude}`);
      setVehicleAvailability(availCheck.data.availability || { Bike: false, Auto: false, Cab: false });

      const fares = {};
      estimates.forEach((r, i) => { if (r.data.success) fares[vehicleTypes[i]] = r.data.estimate; });
      setFareData(fares);
      setStep(3);
    } catch (err) { 
        if (err.response?.status === 400 && err.response?.data?.message?.includes("Dues")) {
            setDebtError(err.response.data.message);
        } else {
            toast.error("Sector Sync Error: Check your connection."); 
        }
    } finally { setLoading(false); }
  };

  const handleAuthorization = async () => {
    setLoading(true);
    try {
      const res = await authAxios.post("/user/book-parcel", {
        pickup: locationData.pickup, drop: locationData.drop, vehicleType: selectedVehicle,
        parcelDetails, distanceKm: routeInfo.distance, durationMin: routeInfo.duration,
        couponCode: appliedOffer?.code, discountApplied: appliedOffer?.discount || 0
      });
      if (res.data.success) { setConfirmedRide(res.data.ride); setStep(4); toast.success("Asset Deployed!"); }
    } catch (err) { 
        if (err.response?.data?.message) {
            toast.error(err.response.data.message);
        } else {
            toast.error("Deployment Failed"); 
        }
    } finally { setLoading(false); }
  };

  const resetProcess = () => {
    setDebtError(null);
    setStep(1);
  };

  return (
    <div className="h-screen w-full bg-[#f8fafc] relative overflow-hidden font-sans select-none flex flex-col">
      
      {/* BACKGROUND LAYER */}
      <div className="absolute inset-0 z-0">
        {step === 1 ? (
          <div className="w-full h-full bg-gradient-to-b from-[#f8fafc] to-[#e2e8f0] flex flex-col items-center pt-24 overflow-hidden">
             <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center gap-4">
                <div className="w-24 h-24 bg-white rounded-[2.5rem] shadow-2xl flex items-center justify-center border-2 border-indigo-50">
                    <Package size={48} className="text-indigo-600" />
                </div>
                <div className="text-center">
                    <h1 className="text-4xl font-black italic text-slate-900 tracking-tighter uppercase leading-none">GoSafey <span className="text-indigo-600">PARCEL</span></h1>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] mt-2">Logistics Command Center</p>
                </div>
             </motion.div>
          </div>
        ) : (
          <div className={`w-full h-full transition-all duration-1000 ${step === 4 ? 'blur-3xl opacity-20 scale-110' : 'opacity-100'}`}>
            <Map {...viewState} ref={mapRef} onMove={e => setViewState(e.viewState)} mapStyle="mapbox://styles/mapbox/light-v11" mapboxAccessToken={MAPBOX_TOKEN}>
              {routeInfo.polyline && (
                <Source id="route" type="geojson" data={routeInfo.polyline}>
                  <Layer id="route-line" type="line" paint={{ 'line-color': '#10b981', 'line-width': 6, 'line-cap': 'round' }} />
                </Source>
              )}
              {locationData.pickup?.coords && (
                <Marker {...locationData.pickup.coords}>
                  <div className="w-12 h-12 bg-indigo-500/20 rounded-full animate-ping flex items-center justify-center">
                      <div className="w-3 h-3 bg-indigo-600 rounded-full border-2 border-white shadow-xl" />
                  </div>
                </Marker>
              )}
            </Map>
          </div>
        )}
      </div>

      {/* CUSTOM CANCELLATION MODAL */}
      <AnimatePresence>
        {isCancelModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }} 
            className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-md flex items-end justify-center p-4"
          >
            <motion.div 
              initial={{ y: "100%" }} 
              animate={{ y: 0 }} 
              exit={{ y: "100%" }} 
              className="bg-white w-full max-w-lg rounded-[3.5rem] overflow-hidden shadow-2xl border border-white/20"
            >
              <div className="p-10 space-y-8">
                <div className="flex justify-between items-start">
                    <div className="space-y-1">
                        <h2 className="text-3xl font-black italic uppercase text-slate-900 tracking-tighter">Abort Mission?</h2>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Select a protocol reason</p>
                    </div>
                    <button onClick={() => setIsCancelModalOpen(false)} className="p-4 bg-slate-50 rounded-2xl text-slate-400"><X size={20} /></button>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {cancellationReasons.map((reason) => (
                    <button 
                      key={reason} 
                      onClick={() => setCancelReason(reason)} 
                      className={`p-5 rounded-3xl border-2 text-left transition-all flex items-center justify-between ${cancelReason === reason ? 'border-indigo-600 bg-indigo-50' : 'border-slate-50 bg-white'}`}
                    >
                      <span className={`text-xs font-black uppercase tracking-tight ${cancelReason === reason ? 'text-indigo-600' : 'text-slate-600'}`}>{reason}</span>
                      {cancelReason === reason && <CheckCircle2 size={18} className="text-indigo-600" />}
                    </button>
                  ))}
                </div>

                {cancelReason === "Other" && (
                   <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
                     <textarea 
                        value={customReason} 
                        onChange={(e) => setCustomReason(e.target.value)}
                        placeholder="EXPLAIN PROTOCOL BREACH..." 
                        className="w-full bg-slate-50 border-2 border-slate-100 rounded-[2rem] p-6 text-xs font-bold outline-none focus:border-indigo-200 transition-all h-32 resize-none"
                     />
                   </motion.div>
                )}

                <div className="flex gap-4">
                  <button onClick={() => setIsCancelModalOpen(false)} className="flex-1 py-7 rounded-[2rem] bg-slate-50 text-slate-400 font-black uppercase text-[10px] tracking-widest active:scale-95 transition-all">DISMISS</button>
                  <button 
                    disabled={!cancelReason || (cancelReason === 'Other' && !customReason) || loading}
                    onClick={executeCancellation} 
                    className="flex-1 py-7 rounded-[2rem] bg-rose-500 text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-rose-200 active:scale-95 transition-all disabled:opacity-30"
                  >
                    {loading ? <Loader2 className="animate-spin mx-auto" /> : "CONFIRM ABORT"}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DRAWER INTERFACE */}
      <motion.div 
        animate={step === 4 ? "expanded" : isMinimized ? "minimized" : "expanded"} 
        variants={drawerVariants} 
        className={`absolute bottom-0 left-0 right-0 z-30 bg-white/70 backdrop-blur-3xl border-t border-white/40 shadow-2xl ${step === 4 ? 'h-full pt-16' : 'rounded-t-[4rem]'}`}
      >
        
        {step !== 4 && (
            <div onClick={() => step > 1 && setIsMinimized(!isMinimized)} className="w-full py-6 flex flex-col items-center cursor-pointer">
                <div className="w-14 h-1.5 bg-slate-200 rounded-full shadow-inner" />
            </div>
        )}

        <div className={`max-w-2xl mx-auto px-8 pb-12 ${step === 1 ? 'overflow-hidden h-full' : 'overflow-y-auto max-h-[85vh]'} no-scrollbar`}>
          <AnimatePresence mode="wait">

            {/* DEBT ERROR SCREEN */}
            {debtError ? (
               <motion.div key="debt" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="py-10 text-center space-y-8">
                  <div className="w-24 h-24 bg-rose-50 rounded-[2rem] mx-auto flex items-center justify-center border-2 border-rose-100">
                    <ShieldAlert size={48} className="text-rose-500 animate-pulse" />
                  </div>
                  <div className="space-y-3">
                    <h2 className="text-2xl font-black italic uppercase text-slate-900 tracking-tighter">Access Restricted</h2>
                    <p className="text-sm font-bold text-slate-500 leading-relaxed px-4">{debtError}</p>
                  </div>
                  <div className="bg-rose-50 p-6 rounded-3xl border border-rose-100 flex items-center gap-4 text-left">
                    <AlertTriangle className="text-rose-500 shrink-0" size={24} />
                    <p className="text-[10px] font-black uppercase text-rose-800 tracking-wider">Protocol requires all outstanding dues to be cleared before new deployments.</p>
                  </div>
                  <div className="flex gap-3">
                    <button onClick={resetProcess} className="flex-1 bg-slate-900 text-white py-6 rounded-3xl font-black uppercase text-xs tracking-widest shadow-xl flex items-center justify-center gap-3">
                        <RefreshCcw size={18} /> RETRY
                    </button>
                    <button onClick={() => navigate("/wallet")} className="flex-1 bg-white border-2 border-slate-100 text-slate-900 py-6 rounded-3xl font-black uppercase text-xs tracking-widest shadow-sm flex items-center justify-center gap-3">
                        <CreditCard size={18} /> WALLET
                    </button>
                  </div>
               </motion.div>
            ) : step === 1 ? (
              <motion.div 
                key="s1" 
                initial={{ opacity: 0, y: 30 }} 
                animate={{ opacity: 1, y: 0 }} 
                exit={{ opacity: 0, y: -30 }} 
                className="flex flex-col h-full"
              >
                <div className="w-full pt-2 mb-8">
                     <LocationPicker 
                        onLocationSelect={(t, d) => setLocationData(prev => ({ ...prev, [t]: d }))} 
                        locationData={locationData} 
                        hideMap={true} 
                     />
                </div>

                <div className="space-y-6 mt-auto pb-4">
                  <button 
                    disabled={!locationData.pickup || !locationData.drop}
                    onClick={() => setStep(2)} 
                    className="w-full bg-slate-900 text-white py-6 rounded-2xl font-black uppercase tracking-[0.2em] text-sm shadow-xl flex items-center justify-center gap-4 active:scale-95 disabled:opacity-50 transition-all"
                  >
                    CONTINUE PROTOCOL <ArrowRight size={20} />
                  </button>
                  <p className="text-center text-[10px] font-black text-slate-400 uppercase tracking-widest italic animate-pulse">Establishing Secure Connection...</p>
                </div>
              </motion.div>
            ) : step === 2 ? (
               <motion.div key="s2" initial={{ x: 100, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="space-y-8">
                  <div className="flex items-center gap-4"><button onClick={() => setStep(1)} className="p-4 bg-white rounded-2xl shadow-sm"><ChevronLeft size={24} /></button><h3 className="text-2xl font-black uppercase text-slate-900 italic tracking-tighter leading-none">SPECIFICATIONS</h3></div>
                  <div className="grid grid-cols-4 gap-3">
                    {[{ id: 'Food', icon: Utensils, label: 'FOOD' }, { id: 'Doc', icon: FileText, label: 'FILES' }, { id: 'Gadget', icon: Smartphone, label: 'TECH' }, { id: 'Gift', icon: Gift, label: 'LUX' }].map(c => (
                      <button key={c.id} onClick={() => setParcelDetails({ ...parcelDetails, category: c.id })} className={`flex flex-col items-center gap-4 py-6 rounded-[2.2rem] border-2 transition-all ${parcelDetails.category === c.id ? 'border-indigo-600 bg-indigo-50 text-indigo-600 shadow-inner' : 'border-slate-100 bg-white text-slate-400'}`}><c.icon size={24} /><span className="text-[9px] font-black tracking-widest">{c.label}</span></button>
                    ))}
                  </div>
                  <div className="space-y-4">
                      <input value={parcelDetails.receiverName} onChange={e => setParcelDetails({ ...parcelDetails, receiverName: e.target.value })} className="w-full bg-slate-50 p-6 rounded-3xl font-bold border border-slate-100 outline-none focus:bg-white transition-all" placeholder="RECIPIENT NAME" />
                      <input maxLength={10} value={parcelDetails.receiverPhone} onChange={e => setParcelDetails({ ...parcelDetails, receiverPhone: e.target.value.replace(/\D/g, '') })} className="w-full bg-slate-50 p-6 rounded-3xl font-bold border border-slate-100 outline-none focus:bg-white transition-all" placeholder="SECURE MOBILE" />
                  </div>
                  <button disabled={parcelDetails.receiverPhone.length < 10 || !parcelDetails.receiverName || loading} onClick={handleToPricing} className="w-full bg-slate-900 text-white py-8 rounded-[2.5rem] font-black uppercase tracking-[0.2em] shadow-2xl transition-all active:scale-95 disabled:opacity-20">{loading ? <Loader2 className="animate-spin mx-auto" /> : "SCAN SECTOR"}</button>
               </motion.div>
            ) : step === 3 ? (
                <motion.div key="s3" initial={{ x: 100, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="space-y-6">
                    <div onClick={() => setIsPromoOpen(true)} className="p-5 bg-orange-50 border-2 border-orange-100 rounded-[2.2rem] flex items-center justify-between cursor-pointer active:scale-95 transition-all">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-orange-500 rounded-2xl flex items-center justify-center text-white shadow-lg"><TicketPercent size={24} /></div>
                            <div><p className="text-[10px] font-black uppercase text-orange-900 leading-none">{appliedOffer ? `SECURED: ${appliedOffer.code}` : "ADD PROMO CODE"}</p></div>
                        </div>
                        <ArrowRight size={20} className="text-orange-400" />
                    </div>

                    <div className="space-y-3">
                        {['Bike', 'Auto', 'Cab'].map(v => {
                            const isAvailable = vehicleAvailability[v];
                            const originalFare = fareData[v] || 0;
                            const finalFare = appliedOffer ? Math.max(originalFare - appliedOffer.discount, 0) : originalFare;
                            return (
                                <div key={v} onClick={() => isAvailable && setSelectedVehicle(v)} className={`p-5 rounded-[2.5rem] border-2 flex items-center justify-between cursor-pointer transition-all ${!isAvailable ? 'opacity-30 grayscale bg-slate-50 cursor-not-allowed border-dashed' : selectedVehicle === v ? "border-indigo-600 bg-indigo-50/50 shadow-inner" : "border-slate-100 bg-white"}`}>
                                    <div className="flex items-center gap-5">
                                        <div className={`p-4 rounded-2xl ${isAvailable && selectedVehicle === v ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-400"}`}>{v === 'Bike' ? <Bike size={32} /> : v === 'Auto' ? <Truck size={32} /> : <Car size={32} />}</div>
                                        <div><span className="font-black text-sm uppercase text-slate-900 tracking-tighter leading-none">{v} AGENT</span><p className={`text-[9px] font-bold mt-1 ${!isAvailable ? 'text-rose-500' : 'text-slate-400'}`}>{isAvailable ? 'READY' : 'OFFLINE'}</p></div>
                                    </div>
                                    <div className="text-right">
                                        {isAvailable && appliedOffer && <p className="text-[10px] text-slate-300 line-through">₹{originalFare}</p>}
                                        <p className={`text-3xl font-black italic ${isAvailable ? 'text-slate-900' : 'text-slate-300'}`}>{isAvailable ? `₹${finalFare}` : '--'}</p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <button onClick={handleAuthorization} disabled={loading || !vehicleAvailability[selectedVehicle]} className="w-full bg-slate-900 text-white py-8 rounded-[2.5rem] font-black uppercase text-xs shadow-2xl active:scale-95 transition-all">
                        {loading ? <Loader2 className="animate-spin mx-auto" /> : "AUTHORIZE DEPLOYMENT"}
                    </button>
                </motion.div>
            ) : confirmedRide && (
                <motion.div key="s4" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-8 h-full pt-10">
                    <div className="text-center space-y-4">
                        <div className="w-32 h-32 bg-slate-900 rounded-[3rem] mx-auto flex items-center justify-center text-white shadow-2xl animate-pulse">
                            {confirmedRide.status === 'accepted' || confirmedRide.status === 'arrived' ? <Bike size={64} /> : <Package size={64} />}
                        </div>
                        <h2 className="text-4xl font-black italic uppercase text-slate-900 tracking-tighter leading-none">TRACKING <span className="text-indigo-600">LIVE</span></h2>
                        <div className="inline-flex items-center gap-3 bg-indigo-50 px-6 py-2 rounded-full border border-indigo-100">
                             <div className="w-2.5 h-2.5 bg-indigo-500 rounded-full animate-ping" />
                             <span className="text-[11px] font-black uppercase text-indigo-600 tracking-widest">{confirmedRide.status}</span>
                        </div>
                    </div>

                    {/* DRIVER INFO IF ASSIGNED */}
                    {confirmedRide.driver && (
                        <div className="bg-white p-6 rounded-[3rem] border-2 border-indigo-50 shadow-sm flex items-center gap-5">
                            <div className="w-16 h-16 bg-slate-100 rounded-2xl overflow-hidden border-2 border-white shadow-sm">
                                {confirmedRide.driver.profilePhoto ? (
                                    <img src={confirmedRide.driver.profilePhoto.url} className="w-full h-full object-cover" alt="Driver" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-slate-300"><User size={32} /></div>
                                )}
                            </div>
                            <div className="flex-1">
                                <h4 className="font-black uppercase text-slate-900 leading-none">{confirmedRide.driver.fullName}</h4>
                                <div className="flex items-center gap-2 mt-2">
                                    <div className="flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-100">
                                        <Star size={10} className="fill-emerald-500 text-emerald-500" />
                                        <span className="text-[10px] font-black text-emerald-700">
                                          {typeof confirmedRide.driver.rating === 'object' 
                                            ? confirmedRide.driver.rating.average 
                                            : (confirmedRide.driver.rating || '5.0')}
                                        </span>
                                    </div>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{confirmedRide.driver.vehicle?.plateNumber || confirmedRide.driver.vehicle?.type}</span>
                                </div>
                            </div>
                            <a href={`tel:${confirmedRide.driver.phone}`} className="p-4 bg-indigo-600 text-white rounded-2xl shadow-lg shadow-indigo-100"><Phone size={20} /></a>
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-slate-900 p-8 rounded-[3.5rem] text-center text-white shadow-2xl relative overflow-hidden">
                            <p className="text-[10px] font-black text-indigo-400 uppercase mb-2 tracking-widest">AUTH CODE</p>
                            <h3 className="text-4xl font-black italic tracking-tighter text-indigo-500">#{confirmedRide.otp}</h3>
                        </div>
                        <div className="bg-white p-8 rounded-[3.5rem] text-center border-2 border-slate-50 shadow-inner flex flex-col justify-center">
                             <p className="text-[10px] font-black text-slate-400 uppercase mb-2 tracking-widest leading-none">DISTANCE</p>
                             <h3 className="text-2xl font-black uppercase text-slate-900 truncate italic">{confirmedRide.distanceKm} KM</h3>
                        </div>
                    </div>

                    <div className="bg-white border-2 border-slate-100 p-10 rounded-[4rem] shadow-xl relative overflow-hidden">
                        <div className="flex justify-between items-end relative z-10">
                            <div className="space-y-2">
                                <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest leading-none">RECIPIENT</p>
                                <h4 className="text-2xl font-black italic uppercase text-slate-900 tracking-tighter">{confirmedRide.parcelDetails?.receiverName}</h4>
                            </div>
                            <div className="text-right">
                                <p className="text-[11px] font-black text-indigo-500 uppercase tracking-widest leading-none mb-1">FEE</p>
                                <h4 className="text-4xl font-black italic text-slate-900 tracking-tighter">₹{confirmedRide.fare}</h4>
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-4">
                        {confirmedRide.status === 'requested' && (
                           <button onClick={handleCancelMission} className="p-6 bg-rose-50 text-rose-500 rounded-[2.5rem] border-2 border-rose-100 active:scale-95 transition-all hover:bg-rose-500 hover:text-white"><Trash2 size={24} /></button>
                        )}
                        <button onClick={() => navigate("/dashboard")} className="flex-1 bg-slate-100 text-slate-500 py-7 rounded-[2.5rem] font-black uppercase text-[11px] active:scale-95 transition-all">RETURN HOME</button>
                        <a href={`tel:${confirmedRide.parcelDetails?.receiverPhone}`} className="bg-indigo-600 text-white p-8 rounded-[2.5rem] shadow-2xl active:scale-95"><Phone size={24} /></a>
                    </div>
                </motion.div>
            )}

          </AnimatePresence>
        </div>
      </motion.div>

      <PromoSheet isOpen={isPromoOpen} onClose={() => setIsPromoOpen(false)} currentFare={fareData[selectedVehicle] || 0} city={locationData.pickup?.city} onApply={(data) => setAppliedOffer(data)} />
    </div>
  );
};

export default BookParcel;