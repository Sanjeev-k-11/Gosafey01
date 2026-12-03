import React, { useState, useEffect, useContext, useRef } from "react"; // Added useRef
import { AppContext } from "../context/AppContext";
import { motion, AnimatePresence } from "framer-motion";
import Map, { Marker, Source, Layer } from "react-map-gl"; 
import "mapbox-gl/dist/mapbox-gl.css";
import { 
  MapPin, ChevronRight, User, Phone, CheckCircle2, 
  XCircle, Navigation, Star, ArrowLeft, Car, Calendar, History, Loader2,
  Clock, CreditCard, Zap, Package, MapPinned, MoreHorizontal, ShieldCheck,
  TrendingDown, Banknote, Percent, Info, ShieldAlert, ArrowRight
} from "lucide-react";
import toast from "react-hot-toast";

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;

const MyRides = () => {
  const { authAxios, token, driverToken, isAuthLoading } = useContext(AppContext);
  const [rides, setRides] = useState([]);
  const [selectedRide, setSelectedRide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [routeGeo, setRouteGeo] = useState(null);
  const mapRef = useRef(); // Logic: Added ref to control map camera

  const fetchRides = async () => {
    const activeToken = token || driverToken || localStorage.getItem('userToken') || localStorage.getItem('driverToken');
    if (!activeToken) { setLoading(false); return; }

    try {
      setLoading(true);
      const res = await authAxios.get("/ride/my-historys");
      if (res.data.success) {
        setRides(res.data.rides || []);
      }
    } catch (err) {
      if (err.response?.status !== 401) toast.error("Failed to load history");
    } finally { setLoading(false); }
  };

  const fetchRouteLine = async (pickup, drop) => {
    try {
      const res = await fetch(
        `https://api.mapbox.com/directions/v5/mapbox/driving/${pickup[0]},${pickup[1]};${drop[0]},${drop[1]}?geometries=geojson&overview=full&access_token=${MAPBOX_TOKEN}`
      );
      const data = await res.json();

      if (data.routes && data.routes[0]) {
        setRouteGeo({
          type: "Feature",
          geometry: data.routes[0].geometry,
        });

        // Logic: Automatically fit map bounds to show the entire highlighted direction
        if (mapRef.current) {
          const coordinates = data.routes[0].geometry.coordinates;
          const bounds = coordinates.reduce((acc, coord) => {
            return [
              [Math.min(acc[0][0], coord[0]), Math.min(acc[0][1], coord[1])],
              [Math.max(acc[1][0], coord[0]), Math.max(acc[1][1], coord[1])]
            ];
          }, [[coordinates[0][0], coordinates[0][1]], [coordinates[0][0], coordinates[0][1]]]);

          mapRef.current.fitBounds(bounds, { padding: 80, duration: 2000 });
        }
      }
    } catch (err) {
      console.error("Route error", err);
    }
  };

  useEffect(() => {
    if (selectedRide?.pickup?.location?.coordinates && selectedRide?.drop?.location?.coordinates) {
      fetchRouteLine(
        selectedRide.pickup.location.coordinates,
        selectedRide.drop.location.coordinates
      );
    } else {
      setRouteGeo(null);
    }
  }, [selectedRide]);

  useEffect(() => {
    if (!isAuthLoading) fetchRides();
  }, [isAuthLoading, token, driverToken]);

  useEffect(() => {
    let interval;
    const activeStatuses = ['requested', 'accepted', 'arrived', 'ongoing'];
    if (selectedRide && activeStatuses.includes(selectedRide.status)) {
      interval = setInterval(async () => {
        try {
          const res = await authAxios.get(`/ride/status/${selectedRide._id}`);
          if (res.data.success) setSelectedRide(res.data.ride);
        } catch (e) { if (e.response?.status === 401) clearInterval(interval); }
      }, 5000);
    }
    return () => clearInterval(interval);
  }, [selectedRide, authAxios]);

  const activeRide = rides.find(r => ['requested', 'accepted', 'arrived', 'ongoing'].includes(r.status));
  const pastRides = rides.filter(r => ['completed', 'cancelled'].includes(r.status)).slice(0, 15);

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'text-emerald-500 bg-emerald-50 border-emerald-100';
      case 'cancelled': return 'text-rose-500 bg-rose-50 border-rose-100';
      case 'ongoing': return 'text-blue-500 bg-blue-50 border-blue-100';
      default: return 'text-amber-500 bg-amber-50 border-amber-100';
    }
  };

  if (isAuthLoading || loading) {
    return (
      <div className="h-screen bg-white flex flex-col items-center justify-center gap-4">
        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }} className="relative">
            <div className="w-16 h-16 border-4 border-slate-100 border-t-slate-900 rounded-full" />
            <Zap className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-slate-900" size={20} />
        </motion.div>
        <p className="text-slate-400 font-black tracking-[0.3em] text-[10px] uppercase animate-pulse">Accessing Encrypted Logs</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDFDFD] text-slate-900 pb-32 font-sans overflow-x-hidden">
      <AnimatePresence mode="wait">
        {!selectedRide ? (
          <motion.div 
            key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="p-6 space-y-8 max-w-2xl mx-auto"
          >
            {/* --- HEADER --- */}
            <header className="flex justify-between items-end pt-10">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                    <div className="w-12 h-1.5 bg-slate-900 rounded-full" />
                    <p className="text-slate-400 text-[10px] uppercase font-black tracking-[0.2em]">Activity Database</p>
                </div>
                <h1 className="text-5xl font-black italic tracking-tighter text-slate-900 uppercase leading-none">MY <span className="text-blue-600">JOURNEYS</span></h1>
              </div>
              <div className="bg-slate-900 text-white px-4 py-2 rounded-2xl shadow-xl">
                 <p className="text-xl font-black italic leading-none">{rides.length}</p>
              </div>
            </header>

            {/* --- LIVE TRIP --- */}
            {activeRide && (
              <section className="space-y-4">
                <div className="flex items-center gap-2 px-2">
                    <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"/>
                    <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Active Operations</h2>
                </div>
                <motion.div 
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSelectedRide(activeRide)} 
                  className="bg-slate-900 text-white p-10 rounded-[3.5rem] relative overflow-hidden shadow-2xl transition-all cursor-pointer group"
                >
                  <div className="absolute -right-4 -top-4 opacity-10 group-hover:rotate-12 transition-transform">
                      {activeRide.isParcel ? <Package size={140}/> : <Car size={140}/>}
                  </div>
                  <div className="relative z-10 space-y-6">
                    <div className="flex items-center gap-3">
                        <span className="px-4 py-1.5 bg-blue-600 text-[9px] font-black rounded-full uppercase tracking-widest">
                            {activeRide.status}
                        </span>
                        {activeRide.isParcel && <span className="text-[9px] font-black text-amber-400 tracking-widest uppercase">Parcel Protocol</span>}
                    </div>
                    <div className="space-y-1">
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Ongoing Target</p>
                        <h3 className="font-black text-2xl italic uppercase truncate pr-10 tracking-tight">
                            {activeRide.drop?.address?.split(',')[0]}
                        </h3>
                    </div>
                    <div className="flex items-center justify-between pt-4 border-t border-white/10">
                        <div className="flex items-center gap-2">
                            <Navigation size={14} className="text-emerald-400 animate-bounce"/>
                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-300">Live Tracking Active</p>
                        </div>
                        <ArrowRight size={20} className="text-blue-500" />
                    </div>
                  </div>
                </motion.div>
              </section>
            )}

            {/* --- HISTORY LIST --- */}
            <section className="space-y-6">
              <div className="flex items-center justify-between px-2">
                <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Mission History</h2>
                <History size={16} className="text-slate-300"/>
              </div>
              <div className="grid gap-5">
                {pastRides.map((ride, idx) => (
                    <motion.div 
                      key={ride._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }}
                      onClick={() => setSelectedRide(ride)} 
                      className="bg-white border border-slate-100 p-6 rounded-[2.8rem] shadow-sm hover:shadow-2xl hover:border-blue-100 transition-all cursor-pointer flex items-center gap-5 group"
                    >
                      <div className={`w-16 h-16 rounded-[1.8rem] flex items-center justify-center shrink-0 shadow-inner ${ride.status === 'completed' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                         {ride.isParcel ? <Package size={24}/> : (ride.status === 'completed' ? <CheckCircle2 size={24}/> : <XCircle size={24}/>)}
                      </div>
                      <div className="flex-1 overflow-hidden space-y-1">
                        <div className="flex items-center gap-2">
                            <p className="text-[9px] font-black text-slate-400 uppercase">
 {new Date(ride.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                             </p>
                            <div className="w-1 h-1 rounded-full bg-slate-200"/>
                            <p className="text-[9px] font-black text-blue-500 uppercase">{ride.vehicleType}</p>
                        </div>
                        <h4 className="font-black text-sm uppercase tracking-tight text-slate-800 truncate">
                            {ride.drop?.address?.split(',')[0] || "Unknown Destination"}
                        </h4>
                      </div>
                      <div className="text-right space-y-1">
                         <p className="font-black text-slate-900 text-xl italic tracking-tighter">₹{ride.fare}</p>
                         <div className={`text-[7px] font-black uppercase px-3 py-1 rounded-full border ${getStatusColor(ride.status)}`}>
                            {ride.status}
                         </div>
                      </div>
                    </motion.div>
                ))}
              </div>
            </section>
          </motion.div>
        ) : (
          /* --- ENHANCED DETAIL VIEW --- */
          <motion.div 
            key="details" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: "spring", damping: 28, stiffness: 220 }}
            className="fixed inset-0 z-30 bg-white flex flex-col"
          >
             {/* Header Overlay */}
             <div className="absolute top-0 left-0 w-full z-[60] p-8 flex justify-between items-center">
                <button 
                    onClick={() => setSelectedRide(null)} 
                    className="bg-white/90 backdrop-blur-xl p-5 rounded-[2rem] shadow-2xl text-slate-900 border border-white active:scale-90 transition-all"
                >
                    <ArrowLeft size={20}/>
                </button>
                <div className="bg-slate-900/80 backdrop-blur-xl px-6 py-3 rounded-full border border-white/20">
                    <p className="text-[10px] font-black text-white uppercase tracking-widest">Record #{selectedRide._id.slice(-6).toUpperCase()}</p>
                </div>
             </div>
             
             {/* Map Section */}
             <div className="h-[48vh] w-full relative">
                <Map
                  ref={mapRef} // Logic: Attached ref here
                  initialViewState={{
                    longitude: selectedRide.pickup?.location?.coordinates[0] || 77.5946,
                    latitude: selectedRide.pickup?.location?.coordinates[1] || 12.9716,
                    zoom: 13, pitch: 50
                  }}
                  mapboxAccessToken={MAPBOX_TOKEN}
                  mapStyle="mapbox://styles/mapbox/navigation-day-v1"
                  style={{ width: "100%", height: "100%" }}
                >
                   {routeGeo && (
                    <Source id="route" type="geojson" data={routeGeo}>
                        <Layer
                        id="route-glow"
                        type="line"
                        paint={{ "line-color": "#3b82f6", "line-width": 16, "line-opacity": 0.2 }}
                        />
                        <Layer
                        id="route-line"
                        type="line"
                        layout={{ "line-cap": "round", "line-join": "round" }}
                        paint={{ "line-color": "#2563eb", "line-width": 7 }}
                        />
                    </Source>
                    )}

                   <Marker longitude={selectedRide.pickup?.location?.coordinates[0]} latitude={selectedRide.pickup?.location?.coordinates[1]}>
                      <div className="relative flex flex-col items-center group">
                          <div className="absolute w-12 h-12 bg-emerald-500/20 rounded-full animate-ping" />
                          <div className="relative z-10 p-3 bg-white rounded-2xl shadow-2xl border-2 border-emerald-500">
                             <Zap size={18} className="text-emerald-600" fill="currentColor"/>
                          </div>
                      </div>
                   </Marker>

                   <Marker longitude={selectedRide.drop?.location?.coordinates[0]} latitude={selectedRide.drop?.location?.coordinates[1]}>
                      <div className="relative flex flex-col items-center">
                          <div className="absolute w-12 h-12 bg-blue-500/20 rounded-full animate-pulse" />
                          <div className="relative z-10 p-3 bg-white rounded-2xl shadow-2xl border-2 border-blue-600">
                             <MapPin size={18} className="text-blue-600" fill="currentColor"/>
                          </div>
                      </div>
                   </Marker>
                </Map>
                <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-white via-white/80 to-transparent" />
             </div>

             {/* Details Body */}
             <div className="flex-1 bg-white -mt-16 relative z-10 rounded-t-[5rem] shadow-[0_-40px_80px_rgba(0,0,0,0.05)] overflow-y-auto px-10 pt-12 pb-32 space-y-10">
                
                {/* --- TOP STATUS & FARE --- */}
                <div className="flex items-center justify-between">
                    <div className="space-y-1">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Final Transaction</p>
                        <h2 className="text-5xl font-black italic text-slate-900 tracking-tighter">₹{selectedRide.fare}</h2>
                    </div>
                    <div className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase border tracking-[0.2em] shadow-sm ${getStatusColor(selectedRide.status)}`}>
                        {selectedRide.status}
                    </div>
                </div>

                {/* --- 📉 FINANCIAL BREAKDOWN --- */}
{selectedRide.status === 'completed' && (
  <div className="bg-slate-50 p-8 rounded-[3.5rem] border border-slate-100 space-y-6">
    
    <h3 className="text-[11px] font-black uppercase tracking-widest text-slate-900">
      Settlement Breakdown
    </h3>

    <div className="space-y-4 px-2">

      {/* Gross */}
      <div className="flex justify-between">
        <p className="text-xs font-bold text-slate-500 uppercase">
          Gross Booking Amount
        </p>
        <p className="text-sm font-black text-slate-900">
          ₹{selectedRide.fare}
        </p>
      </div>

      {/* Offer Deduction */}
      {selectedRide.offerDiscount > 0 && (
        <div className="flex justify-between py-4 border-y border-dashed border-slate-200">
          <p className="text-xs font-bold text-rose-500 uppercase">
            Offer Discount
          </p>
          <p className="text-sm font-black text-rose-600">
            - ₹{selectedRide.offerDiscount}
          </p>
        </div>
      )}

      {/* Final Amount */}
      <div className="flex justify-between">
        <p className="text-xs font-black text-slate-900 uppercase">
          Final Amount
        </p>
        <p className="text-sm font-black text-emerald-600">
          ₹{selectedRide.fare - (selectedRide.offerDiscount || 0)}
        </p>
      </div>

    </div>
  </div>
)}

                {/* --- CANCELLATION LOG --- */}
                {selectedRide.status === 'cancelled' && (
                    <div className="bg-rose-50 p-8 rounded-[3.5rem] border-2 border-rose-100 space-y-4">
                        <div className="flex items-center gap-3">
                            <ShieldAlert size={20} className="text-rose-500" />
                            <h3 className="text-[11px] font-black uppercase tracking-widest text-rose-600">Incident Report</h3>
                        </div>
                        <p className="text-xs font-bold text-rose-900 italic leading-relaxed">
                            "{selectedRide.cancelReason || "The mission was aborted by the operator before completion."}"
                        </p>
                        <div className="pt-2">
                             <span className="text-[8px] font-black uppercase bg-rose-200 text-rose-700 px-3 py-1 rounded-lg tracking-tighter">
                                Terminated by {selectedRide.cancelledBy || 'System'}
                             </span>
                        </div>
                    </div>
                )}

                {/* --- ROUTE SUMMARY --- */}
                <div className="bg-white border-2 border-slate-50 rounded-[4rem] p-10 space-y-12 shadow-sm">
                   <div className="flex gap-6 relative">
                      <div className="absolute left-[13px] top-8 bottom-[-45px] w-[2px] border-l-2 border-dashed border-slate-200"/>
                      <div className="w-7 h-7 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 relative z-10 border-4 border-white shadow-md">
                        <div className="w-2 h-2 rounded-full bg-emerald-500"/>
                      </div>
                      <div className="flex-1">
                        <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Origin Point</p>
                        <p className="text-sm font-black text-slate-700 mt-1 leading-tight tracking-tight uppercase italic">{selectedRide.pickup?.address}</p>
                      </div>
                   </div>
                   <div className="flex gap-6">
                      <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center shrink-0 relative z-10 border-4 border-white shadow-md">
                        <MapPin size={12} className="text-blue-600" fill="currentColor"/>
                      </div>
                      <div className="flex-1">
                        <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Final Target</p>
                        <p className="text-sm font-black text-slate-700 mt-1 leading-tight tracking-tight uppercase italic">{selectedRide.drop?.address}</p>
                      </div>
                   </div>
                </div>

                {/* --- CAPTAIN/USER CARD --- */}
                {selectedRide.driver && (
                    <div className="bg-slate-900 p-8 rounded-[4rem] text-white flex items-center gap-6 shadow-2xl">
                        <div className="w-20 h-20 bg-slate-800 rounded-[2rem] overflow-hidden border-2 border-slate-700">
                             {selectedRide.driver.profilePhoto ? (
                                <img src={selectedRide.driver.profilePhoto.url} className="w-full h-full object-cover" />
                             ) : <User size={40} className="m-5 text-slate-600" />}
                        </div>
                        <div className="flex-1">
                            <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Assigned Captain</p>
                            <h4 className="text-xl font-black italic uppercase tracking-tighter">{selectedRide.driver.fullName}</h4>
                            <div className="flex items-center gap-2 mt-1">
                                <Star size={12} className="text-amber-400 fill-amber-400" />
                                <span className="text-[10px] font-black text-slate-300">5.0 Security Rating</span>
                            </div>
                        </div>
                    </div>
                )}

                <button 
                  onClick={() => setSelectedRide(null)}
                  className="w-full bg-slate-900 text-white py-8 rounded-[3rem] font-black uppercase text-xs tracking-[0.3em] shadow-2xl active:scale-95 transition-all"
                >
                  DISMISS RECORDS
                </button>
             </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MyRides;