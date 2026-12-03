import React, { useState, useEffect, useContext, useRef, useMemo } from 'react';
import { AppContext } from '../context/AppContext';
import { toast } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MapPin, Navigation, Trash2, Plus, Loader2, 
  ChevronUp, ChevronDown, Power, Search, Info, 
  Target, Bike, Car, Bus, Truck, Share2,
  Clock, Calendar, Users, RotateCcw, Zap, BarChart3, TrendingUp, AlertTriangle
} from "lucide-react";
import axios from 'axios';

// --- CONFIG ---
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN || "";

const vehicleOptions = [
  { id: 'Bike', label: 'Bike', icon: <Bike size={24} /> },
  { id: 'Auto', label: 'Auto', icon: <Navigation size={24} className="rotate-45" /> }, 
  { id: 'Cab', label: 'Cab', icon: <Car size={24} /> },
  { id: 'Bus', label: 'Bus', icon: <Bus size={24} /> },
  { id: 'Van', label: 'Van/Truck', icon: <Truck size={24} /> },
];

const DriverRouteManager = () => {
  const { authAxios, driver } = useContext(AppContext);
  
  // UI States
  const [isFormMinimized, setIsFormMinimized] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Form States
  const [routeName, setRouteName] = useState('');
  const [vehicleType, setVehicleType] = useState('Auto');
  const [passengerLimit, setPassengerLimit] = useState(1);
  const [departureDate, setDepartureDate] = useState('');
  const [departureTime, setDepartureTime] = useState('');
  const [pickup, setPickup] = useState({ address: '', coords: null });
  const [stops, setStops] = useState([{ 
    stopName: '', coords: null, distanceFromStart: 0, fare: 0, estimatedMinutes: 0, order: 1 
  }]);
  
  const [myRoutes, setMyRoutes] = useState([]);
  const [currentLiveCoords, setCurrentLiveCoords] = useState(null);
  const watchIdRef = useRef(null);

  // --- AUTOMATED ANALYTICS FOR FORM ---
  const formStats = useMemo(() => {
    const totalKm = stops.reduce((acc, s) => acc + Number(s.distanceFromStart), 0);
    const totalMins = stops.reduce((acc, s) => acc + Number(s.estimatedMinutes), 0);
    const avgFare = stops.length > 0 ? (stops.reduce((acc, s) => acc + Number(s.fare), 0) / stops.length) : 0;
    const potentialRevenue = stops.reduce((acc, s) => acc + (Number(s.fare) * Number(passengerLimit)), 0);
    
    return { totalKm, totalMins, avgFare, potentialRevenue };
  }, [stops, passengerLimit]);

  // --- DATA FETCHING ---
  const fetchRoutes = async () => {
    try {
      const { data } = await authAxios.get('/driver/my-routes');
      if (data.success) {
        setMyRoutes(data.routes);
        const activeTrip = data.routes.find(r => r.isLive);
        if (activeTrip) startTracking();
      }
    } catch (err) {
      console.error("Fetch Routes Error", err);
    }
  };

  useEffect(() => {
    if (driver) fetchRoutes();
    return () => stopTracking();
  }, [driver]);

  // --- GPS TRACKING LOGIC ---
  const startTracking = () => {
    if (!navigator.geolocation) return;
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const coords = [pos.coords.longitude, pos.coords.latitude];
        setCurrentLiveCoords(coords);
        authAxios.post('/driver/update-live-location', { coords }).catch(() => {});
      },
      () => toast.error("Enable GPS for Live Tracking"),
      { enableHighAccuracy: true }
    );
  };

  const stopTracking = () => {
    if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current);
    setCurrentLiveCoords(null);
  };

  // --- ACTIONS ---
  const handleSaveRoute = async () => {
    if (!routeName || !pickup.coords || !departureDate || !departureTime) {
      return toast.error("Please fill all timing and route details");
    }
    setLoading(true);
    try {
      const payload = {
        routeName, vehicleType, passengerLimit: Number(passengerLimit),
        departureDate, departureTime, pickupPoint: pickup.address,
        stops: stops.map(s => ({ ...s, fare: Number(s.fare), estimatedMinutes: Number(s.estimatedMinutes) }))
      }; 
      const { data } = await authAxios.post('/driver/save-route', payload);
      if (data.success) {
        toast.success("Journey Published to Network!");
        setRouteName(''); setDepartureDate(''); setDepartureTime(''); setPassengerLimit(1);
        setStops([{ stopName: '', coords: null, distanceFromStart: 0, fare: 0, estimatedMinutes: 0, order: 1 }]);
        setIsFormMinimized(true);
        fetchRoutes();
      }
    } catch (err) { toast.error("Failed to save"); } finally { setLoading(false); }
  };

  const handleDeleteRoute = async (id, isLive) => {
    if (isLive) return toast.error("Stop trip before deleting!");
    if (!window.confirm("Are you sure you want to delete this ride?")) return;
    try {
      const { data } = await authAxios.delete(`/driver/delete-route/${id}`);
      if (data.success) {
        toast.success("Route removed");
        setMyRoutes(prev => prev.filter(r => r._id !== id));
      }
    } catch (err) { toast.error("Delete failed"); }
  };

  // ✅ HANDLES THE RESET / START NEXT ROUND BUTTON
  const handleResetTrip = async (templateId) => {
    if (!window.confirm("Start New Round? This will archive current passengers and reset occupancy to 0.")) return;
    try {
      const { data } = await authAxios.post('/driver/reset-route-bookings', { templateId });
      if (data.success) {
        toast.success("Round Reset! All seats available for new bookings. 🚌");
        fetchRoutes();
      }
    } catch (err) { toast.error("Reset failed"); }
  };

  const toggleTrip = async (route) => {
    try {
      if (route.isLive) {
        await authAxios.post('/driver/stop-trip');
        stopTracking();
        toast.success("Broadcast Disconnected");
      } else {
        startTracking();
        navigator.geolocation.getCurrentPosition(async (pos) => {
          const coords = [pos.coords.longitude, pos.coords.latitude];
          await authAxios.post('/driver/start-trip', { templateId: route._id, coords });
          toast.success("Broadcasting Live Signal!");
          fetchRoutes();
        });
      }
      fetchRoutes();
    } catch (err) { toast.error("Sync Error"); }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-32 font-sans text-slate-900">
      
      {/* COMMAND CENTER HEADER */}
      <div className="bg-[#0F172A] text-white p-8 pt-16 rounded-b-[4rem] sticky top-0 z-20 shadow-2xl overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 blur-[100px] rounded-full" />
        <div className="relative flex justify-between items-center max-w-2xl mx-auto">
          <div>
            <div className="flex items-center gap-2 mb-1">
                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                <span className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-400">System Active</span>
            </div>
            <h1 className="text-3xl font-black italic tracking-tighter uppercase leading-none">Fleet Console</h1>
          </div>
          <button 
            onClick={() => setIsFormMinimized(!isFormMinimized)} 
            className={`p-4 rounded-3xl transition-all ${isFormMinimized ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'bg-white/10 text-white'}`}
          >
            {isFormMinimized ? <Plus size={24} /> : <ChevronUp size={24} />}
          </button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-6 mt-8">
        
        {/* LIVE GPS SIGNAL INDICATOR */}
        <AnimatePresence>
          {currentLiveCoords && (
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mb-6 bg-white p-5 rounded-[2.5rem] border-2 border-emerald-500 flex justify-between items-center shadow-xl shadow-emerald-100">
               <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center text-white shadow-lg">
                    <Target size={24} className="animate-spin-slow" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase text-emerald-600 tracking-widest">Global GPS Lock</p>
                    <p className="font-black text-sm text-slate-800 tracking-tight">Broadcasting Signal Alpha-1</p>
                  </div>
               </div>
               <div className="flex gap-2">
                 <div className="w-1 h-4 bg-emerald-500 rounded-full animate-bounce" />
                 <div className="w-1 h-6 bg-emerald-500 rounded-full animate-bounce delay-100" />
                 <div className="w-1 h-3 bg-emerald-500 rounded-full animate-bounce delay-200" />
               </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* CREATE FORM SECTION */}
        <AnimatePresence>
          {!isFormMinimized && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden mb-12">
              <div className="bg-white p-8 rounded-[3.5rem] shadow-2xl space-y-8 border border-slate-100 relative">
                
                {/* 1. Core Config */}
                <div className="space-y-4">
                   <div className="flex items-center gap-2 px-2">
                      <Zap size={16} className="text-amber-500" />
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Primary Specs</p>
                   </div>
                   <LocationInput label="Journey Identity" value={routeName} onChange={setRouteName} isStatic={true} placeholder="E.g. Patna Hub-Express" icon={<Info size={18} />} />
                   
                   <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                          <p className="text-[10px] font-black text-slate-400 ml-4 uppercase">Departure Date</p>
                          <input type="date" className="w-full p-5 rounded-[2rem] border-2 border-slate-50 bg-slate-50 outline-none text-sm font-bold focus:border-emerald-400 focus:bg-white transition-all" value={departureDate} onChange={e => setDepartureDate(e.target.value)} />
                      </div>
                      <div className="space-y-2">
                          <p className="text-[10px] font-black text-slate-400 ml-4 uppercase">Takeoff Time</p>
                          <input type="time" className="w-full p-5 rounded-[2rem] border-2 border-slate-50 bg-slate-50 outline-none text-sm font-bold focus:border-emerald-400 focus:bg-white transition-all" value={departureTime} onChange={e => setDepartureTime(e.target.value)} />
                      </div>
                   </div>

                   <div className="space-y-2">
                      <p className="text-[10px] font-black text-slate-400 ml-4 uppercase tracking-widest">Occupancy Limit</p>
                      <div className="flex items-center p-5 rounded-[2rem] border-2 border-slate-50 bg-slate-50 focus-within:border-emerald-400 focus-within:bg-white transition-all">
                          <Users size={20} className="text-slate-300 mr-4" />
                          <input type="number" className="bg-transparent outline-none text-sm font-black w-full" placeholder="How many seats?" value={passengerLimit} onChange={e => setPassengerLimit(e.target.value)} />
                      </div>
                   </div>
                </div>

                {/* 2. Vehicle Grid */}
                <div className="space-y-4">
                   <p className="text-[10px] font-black text-slate-400 ml-2 uppercase tracking-widest text-center">Unit Selection</p>
                   <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                    {vehicleOptions.map((v) => (
                      <button key={v.id} onClick={() => setVehicleType(v.id)} className={`p-4 rounded-[2rem] border-2 transition-all flex flex-col items-center gap-2 ${vehicleType === v.id ? 'border-emerald-500 bg-emerald-50 text-emerald-600 shadow-md scale-105' : 'border-slate-50 bg-slate-50 text-slate-400'}`}>
                        {v.icon}
                        <span className="text-[9px] font-black uppercase">{v.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Itinerary Building */}
                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2 px-2">
                      <MapPin size={16} className="text-emerald-500" />
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Route Waypoints</p>
                   </div>
                  <LocationInput label="Origin Base" placeholder="Search boarding point..." onSelect={(addr, co) => setPickup({ address: addr, coords: co })} icon={<MapPin size={18} />} />
                  
                  <div className="space-y-4">
                    {stops.map((stop, idx) => (
                      <div key={idx} className="p-6 bg-slate-50/50 rounded-[3rem] relative space-y-5 border border-slate-200">
                        <LocationInput label={`Waypoint ${idx + 1}`} placeholder="Target drop point..." onSelect={async (addr, co) => {
                             let dist = 0;
                             if (pickup?.coords?.length >= 2) {
                               const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${pickup.coords[0]},${pickup.coords[1]};${co[0]},${co[1]}?access_token=${MAPBOX_TOKEN}`;
                               const res = await axios.get(url);
                               if (res.data?.routes?.[0]?.distance != null) {
                                 dist = (res.data.routes[0].distance / 1000).toFixed(1);
                               }
                             }
                             setStops((prev) => prev.map((s, i) => i === idx ? { ...s, stopName: addr, coords: co, distanceFromStart: parseFloat(dist) || 0 } : s));
                          }} icon={<Search size={18} />} />
                        
                        <div className="grid grid-cols-3 gap-3">
                          <div className="bg-white p-3 rounded-2xl border border-slate-100 flex flex-col items-center">
                              <span className="text-[8px] font-black text-slate-300 uppercase">Dist</span>
                              <span className="text-xs font-black text-emerald-500">{stop.distanceFromStart} km</span>
                          </div>
                          <div className="bg-white p-3 rounded-2xl border border-slate-100 flex flex-col items-center">
                              <span className="text-[8px] font-black text-slate-300 uppercase">ETA</span>
                              <input type="number" className="w-full text-center outline-none text-xs font-black" placeholder="Min" value={stop.estimatedMinutes || ''} onChange={e => setStops(prev => prev.map((s, i) => i === idx ? { ...s, estimatedMinutes: e.target.value } : s))} />
                          </div>
                          <div className="bg-white p-3 rounded-2xl border border-slate-100 flex flex-col items-center">
                              <span className="text-[8px] font-black text-slate-300 uppercase">Fare</span>
                              <input type="number" className="w-full text-center outline-none text-xs font-black text-emerald-600" placeholder="₹" value={stop.fare || ''} onChange={e => setStops(prev => prev.map((s, i) => i === idx ? { ...s, fare: e.target.value } : s))} />
                          </div>
                        </div>
                        {idx > 0 && <button onClick={() => setStops(stops.filter((_, i) => i !== idx))} className="absolute -top-2 -right-2 bg-rose-500 text-white p-2.5 rounded-full shadow-lg hover:rotate-90 transition-transform"><Trash2 size={16} /></button>}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-4">
                  <button onClick={() => setStops([...stops, { stopName: '', coords: null, distanceFromStart: 0, fare: 0, estimatedMinutes: 0, order: stops.length + 1 }])} className="flex-1 py-5 bg-slate-100 rounded-[2rem] font-black text-xs uppercase hover:bg-slate-200 transition-all">Add Waypoint</button>
                  <button onClick={handleSaveRoute} disabled={loading} className="flex-[1.5] py-5 bg-emerald-500 text-white rounded-[2rem] font-black text-xs shadow-xl shadow-emerald-200 hover:bg-emerald-600 active:scale-95 transition-all">
                    {loading ? <Loader2 className="animate-spin mx-auto" /> : "PUBLISH NETWORK JOURNEY"}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* REVENUE OVERVIEW & STATS BAR */}
        <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 flex items-center gap-4">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl"><Users size={20}/></div>
                <div>
                    <p className="text-[9px] font-black text-slate-400 uppercase">Live Bookings</p>
                    <p className="text-lg font-black italic">{myRoutes.reduce((acc, r) => acc + (r.bookedCount || 0), 0)} Passengers</p>
                </div>
            </div>
            <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 flex items-center gap-4">
                <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl"><BarChart3 size={20}/></div>
                <div>
                    <p className="text-[9px] font-black text-slate-400 uppercase">Live Reach</p>
                    <p className="text-lg font-black italic">{myRoutes.filter(r => r.isLive).length} Active</p>
                </div>
            </div>
        </div>

        {/* LIST SECTION */}
        <div className="space-y-6">
          <div className="flex items-center justify-between px-4">
            <h3 className="text-[10px] font-black text-slate-400 tracking-widest uppercase italic flex items-center gap-2">
                <Navigation size={12}/> Global Registry
            </h3>
            <span className="text-[10px] font-black text-slate-900 bg-slate-200 px-3 py-1 rounded-full uppercase">{myRoutes.length} Templates</span>
          </div>

          {myRoutes.map((r) => {
             const isFull = (r.bookedCount || 0) >= r.passengerLimit;
             return (
               <motion.div layout key={r._id} className={`p-6 bg-white rounded-[3.5rem] shadow-xl border-4 transition-all ${r.isLive ? 'border-emerald-500' : 'border-white'} ${isFull && r.isLive ? 'ring-4 ring-rose-100' : ''}`}>
                 <div className="flex justify-between items-start mb-6">
                   <div className="flex items-center gap-4">
                     <div className={`w-16 h-16 rounded-[2rem] flex items-center justify-center ${r.isLive ? 'bg-emerald-500 text-white shadow-xl shadow-emerald-200' : 'bg-slate-100 text-slate-400'}`}>
                       {vehicleOptions.find(v => v.id === r.vehicleType)?.icon || <Car size={26} />}
                     </div>
                     <div className="flex flex-col">
                       <h4 className="font-black text-xl text-slate-900 leading-none capitalize italic tracking-tighter mb-2">{r.routeName}</h4>
                       <div className="flex flex-wrap gap-2 mb-2">
                           <span className="text-[8px] font-black bg-purple-50 text-purple-600 px-2.5 py-1 rounded-full uppercase tracking-tighter flex items-center gap-1 border border-purple-100"><RotateCcw size={10} /> Round {r.currentRound || 1}</span>
                           <span className="text-[8px] font-black bg-blue-50 text-blue-600 px-2.5 py-1 rounded-full uppercase tracking-tighter flex items-center gap-1 border border-blue-100"><Calendar size={10} /> {r.departureDate}</span>
                           <span className="text-[8px] font-black bg-emerald-50 text-emerald-600 px-2.5 py-1 rounded-full uppercase tracking-tighter flex items-center gap-1 border border-emerald-100"><Clock size={10} /> {r.departureTime}</span>
                       </div>
                       
                       {/* ✅ REAL-TIME CAPACITY INDICATOR */}
                       <div className="flex items-center gap-2">
                           <div className={`px-3 py-1 rounded-full flex items-center gap-1.5 border ${isFull ? 'bg-rose-50 border-rose-100 text-rose-600' : 'bg-emerald-50 border-emerald-100 text-emerald-600'}`}>
                               <Users size={12} />
                               <span className="text-[10px] font-black uppercase">{r.bookedCount || 0} / {r.passengerLimit} Filled</span>
                           </div>
                           {isFull && <div className="text-rose-500 animate-pulse"><AlertTriangle size={14} /></div>}
                       </div>
                     </div>
                   </div>
                   
                   <div className="flex flex-col gap-2 min-w-[120px]">
                       <button 
                         onClick={() => toggleTrip(r)}
                         className={`px-6 py-4 rounded-[1.8rem] font-black text-[10px] uppercase transition-all flex items-center justify-center gap-2 ${r.isLive ? 'bg-rose-50 text-rose-500 border border-rose-100' : 'bg-emerald-500 text-white shadow-lg shadow-emerald-200'}`}
                       >
                         <Power size={14} /> {r.isLive ? "Disconnect" : "Go Live"}
                       </button>
                       
                       <div className="flex gap-2">
                           {/* ✅ MANUAL RESET FOR NEXT ROUND */}
                           <button onClick={() => handleResetTrip(r._id)} className="flex-1 p-3 bg-slate-900 text-white rounded-2xl flex items-center justify-center hover:bg-emerald-600 transition-colors" title="Start Next Trip Round">
                               <RotateCcw size={16} />
                           </button>
                           {!r.isLive && (
                              <button onClick={() => handleDeleteRoute(r._id, r.isLive)} className="flex-1 p-3 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center hover:bg-rose-500 hover:text-white transition-all" title="Delete Template">
                                 <Trash2 size={16} />
                              </button>
                           )}
                           <button className="flex-1 p-3 bg-slate-50 text-slate-400 rounded-2xl flex items-center justify-center hover:text-blue-500 transition-colors">
                               <Share2 size={16}/>
                           </button>
                       </div>
                   </div>
                 </div>
   
                 {/* Stop Progress Visualizer */}
                 <div className="flex gap-3 overflow-x-auto no-scrollbar py-2">
                   {r.stops.map((s, idx) => (
                      <div key={idx} className="bg-slate-50 p-5 rounded-[2.5rem] min-w-[160px] border border-slate-100 relative overflow-hidden group">
                         <div className="absolute top-0 right-0 w-10 h-10 bg-emerald-500/5 rounded-bl-full group-hover:scale-150 transition-transform" />
                         <div className="flex justify-between items-center mb-2">
                           <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{s.distanceFromStart} KM</span>
                           <span className="text-[8px] font-black text-blue-500 bg-blue-50 px-2 py-0.5 rounded-md flex items-center gap-1">{s.estimatedMinutes}m</span>
                         </div>
                         <p className="font-black text-[13px] text-slate-800 truncate mb-1 uppercase tracking-tighter">{s.stopName.split(',')[0]}</p>
                         <p className="text-emerald-500 font-black text-base italic leading-none">₹{s.fare}</p>
                      </div>
                   ))}
                 </div>
                 
                 {/* Bottom Card Stat */}
                 <div className="mt-4 pt-4 border-t border-slate-50 flex justify-between items-center px-2">
                     <div className="flex items-center gap-2">
                         <TrendingUp size={14} className="text-slate-300"/>
                         <p className="text-[9px] font-black text-slate-300 uppercase">Potential Return (p/round): <span className="text-slate-900 text-xs tracking-tighter italic">₹{r.stops.reduce((acc, s) => acc + (s.fare * r.passengerLimit), 0)}</span></p>
                     </div>
                     <div className={`w-2 h-2 rounded-full ${r.isLive ? 'bg-emerald-400 shadow-[0_0_10px_#4ade80]' : 'bg-slate-200'}`} />
                 </div>
               </motion.div>
             );
          })}
        </div>
      </div>
    </div>
  );
};

// --- LOCATION INPUT COMMANDER ---
const LocationInput = ({ label, placeholder, onSelect, isStatic, value, onChange, icon }) => {
  const [q, setQ] = useState(value || '');
  const [sug, setSug] = useState([]);
  useEffect(() => { if(isStatic) setQ(value); }, [value, isStatic]);

  const fetchSuggestions = async (val) => {
    if (val.length < 3) return setSug([]);
    try {
      const res = await axios.get(`https://api.mapbox.com/geocoding/v5/mapbox.places/${val}.json?access_token=${MAPBOX_TOKEN}&country=IN&limit=5`);
      setSug(res.data.features);
    } catch (err) { console.error("Mapbox Link Failed", err); }
  };

  return (
    <div className="relative">
      <p className="text-[10px] font-black text-slate-400 ml-4 mb-2 uppercase tracking-[0.2em]">{label}</p>
      <div className={`flex items-center p-5 rounded-[2.2rem] border-2 transition-all ${sug.length > 0 ? 'border-emerald-500 bg-white shadow-xl' : 'border-slate-50 bg-slate-50 shadow-inner'}`}>
        <span className="text-slate-300 mr-4">{icon}</span>
        <input 
            className="w-full outline-none font-bold text-slate-700 bg-transparent text-sm placeholder:text-slate-300" 
            placeholder={placeholder} value={q} 
            onChange={(e) => {
                setQ(e.target.value); 
                if(isStatic) return onChange(e.target.value);
                fetchSuggestions(e.target.value);
            }} 
        />
      </div>
      <AnimatePresence>
        {sug.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute z-[100] w-full mt-3 bg-white rounded-[2.5rem] shadow-[0_30px_60px_rgba(0,0,0,0.15)] border border-slate-50 overflow-hidden">
            {sug.map(s => (
                <div key={s.id} onClick={() => { setQ(s.text); setSug([]); onSelect(s.place_name, s.center); }} className="p-5 hover:bg-emerald-50 cursor-pointer border-b border-slate-50 transition-colors group">
                <p className="font-black text-sm text-slate-800 group-hover:text-emerald-600 transition-colors uppercase tracking-tight">{s.text}</p>
                <p className="text-[10px] text-slate-400 truncate mt-1">{s.place_name}</p>
                </div>
            ))}
            </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DriverRouteManager;