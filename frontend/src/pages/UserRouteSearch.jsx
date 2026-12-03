import React, { useState, useEffect, useContext, useMemo } from 'react';
import { AppContext } from '../context/AppContext';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, Clock, MapPin, ArrowRight, 
  Bike, Car, Bus, Truck, Navigation, Loader2,
  Filter, CheckCircle2, ChevronRight, Users, 
  AlertCircle, RotateCcw, ChevronDown, ChevronUp 
} from 'lucide-react';
import { toast } from 'react-hot-toast';

// --- SUB-COMPONENT FOR EACH TRIP CARD ---
const TripCard = ({ route, onBook, loadingGlobal }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const booked = route.bookedCount || 0;
  const limit = route.passengerLimit || 0;
  const isFull = booked >= limit;
  const seatsLeft = limit - booked;

  const getVehicleIcon = (type) => {
    switch (type) {
      case 'Bike': return <Bike size={22} />;
      case 'Bus': case 'Van': return <Bus size={22} />;
      case 'Cab': return <Car size={22} />;
      case 'Auto': return <Navigation size={22} className="rotate-45" />;
      default: return <Navigation size={22} />;
    }
  };

  const calculateArrivalTime = (startTime, addMinutes) => {
    if (!startTime) return "";
    const [hours, minutes] = startTime.split(':').map(Number);
    const date = new Date();
    date.setHours(hours);
    date.setMinutes(minutes + Number(addMinutes));
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-white rounded-[2.5rem] shadow-xl border-2 overflow-hidden transition-all ${
        isFull ? 'border-rose-100' : isExpanded ? 'border-emerald-500 shadow-emerald-100' : 'border-white'
      }`}
    >
      {/* CARD HEADER (Always Visible) */}
      <div 
        onClick={() => setIsExpanded(!isExpanded)}
        className="p-6 cursor-pointer select-none"
      >
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-4">
            <div className={`p-4 rounded-3xl shadow-lg transition-colors ${
              isFull ? 'bg-rose-50 text-rose-400' : 'bg-slate-900 text-emerald-400'
            }`}>
              {getVehicleIcon(route.vehicleType)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-black text-slate-900 uppercase italic tracking-tighter leading-none">{route.routeName}</h3>
                <span className="text-[8px] font-black bg-purple-50 text-purple-600 px-2 py-0.5 rounded-md border border-purple-100 uppercase">Book</span>
              </div>
              <div className="flex items-center gap-3 mt-2">
                  <span className="text-[10px] font-black text-slate-400 flex items-center gap-1 uppercase">
                     <Clock size={12} className="text-emerald-500" /> {route.departureTime}
                  </span>
                  <div className="w-1 h-1 bg-slate-200 rounded-full" />
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{route.vehicleType}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className={`px-4 py-2 rounded-2xl border flex flex-col items-center min-w-[70px] ${
              isFull ? 'bg-rose-50 border-rose-100' : 'bg-emerald-50 border-emerald-100'
            }`}>
                <Users size={14} className={isFull ? 'text-rose-500' : 'text-emerald-500'} />
                <p className={`text-[10px] font-black mt-0.5 uppercase ${isFull ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {isFull ? "FULL" : `${seatsLeft} Left`}
                </p>
            </div>
            <div className={`p-2 rounded-full ${isExpanded ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                {isExpanded ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100">
            <MapPin size={14} className="text-emerald-500" />
            <p className="font-bold text-[11px] text-slate-600 truncate uppercase">{route.pickupPoint}</p>
        </div>
      </div>

      {/* EXPANDABLE DETAILS SECTION */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden bg-slate-50/50 border-t border-slate-100"
          >
            <div className="p-6 space-y-3">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">Available Drop-offs</p>
              {route.stops.map((stop) => (
                <motion.button 
                  whileHover={{ x: 5 }}
                  whileTap={{ scale: 0.98 }}
                  key={stop._id}
                  disabled={isFull || loadingGlobal}
                  onClick={() => onBook(route, stop._id)}
                  className={`w-full flex items-center justify-between p-4 border-2 rounded-[1.8rem] transition-all group ${
                    isFull 
                    ? 'bg-slate-100 border-slate-100 cursor-not-allowed' 
                    : 'bg-white border-white hover:border-emerald-500 shadow-sm'
                  }`}
                >
                  <div className="flex items-center gap-4 text-left">
                    <div className={`w-9 h-9 rounded-2xl flex items-center justify-center transition-all ${
                      isFull ? 'bg-slate-200 text-slate-400' : 'bg-slate-50 text-slate-400 group-hover:bg-emerald-500 group-hover:text-white'
                    }`}>
                      {isFull ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
                    </div>
                    <div>
                      <p className="font-black text-xs text-slate-800 uppercase tracking-tight">{stop.stopName.split(',')[0]}</p>
                      <p className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">
                         Reach ~{calculateArrivalTime(route.departureTime, stop.estimatedMinutes)} • {stop.distanceFromStart} KM
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-base font-black text-slate-900 italic leading-none">₹{stop.fare}</p>
                        <p className={`text-[8px] font-black uppercase mt-1 ${isFull ? 'text-rose-400' : 'text-emerald-500'}`}>
                            {isFull ? "Full" : "Book"}
                        </p>
                      </div>
                      <ChevronRight size={14} className="text-slate-300" />
                  </div>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* BOTTOM STATUS BAR */}
      <div className={`${isFull ? 'bg-rose-500' : 'bg-slate-900'} py-3 px-6 flex justify-between items-center`}>
          <div className="flex items-center gap-2">
            <div className={`w-1.5 h-1.5 rounded-full bg-white ${!isFull && 'animate-pulse'}`} />
            <p className="text-[9px] font-black uppercase text-white tracking-[0.2em]">
              {isFull ? "Next round starting soon" : "Instant Booking Active"}
            </p>
          </div>
          <p className="text-[9px] font-black uppercase text-white/50 tracking-widest">
            ID: {route._id.slice(-6)}
          </p>
      </div>
    </motion.div>
  );
};

const UserRouteSearch = () => {
  const { authAxios } = useContext(AppContext);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [routes, setRoutes] = useState([]);
  const [activeFilter, setActiveFilter] = useState('All');

  const categories = ["All", "Bike", "Auto", "Cab", "Bus", "Van"];

  useEffect(() => {
    handleSearch();
  }, []);

  const handleSearch = async () => {
    setLoading(true);
    try { 
      const { data } = await authAxios.get(`/user/search-routes?query=${searchQuery}`);
      if (data.success) {
        setRoutes(data.routes);
      }
    } catch (err) {
      toast.error("Network Sync Failed");
    } finally {
      setLoading(false);
    }
  };

  const filteredRoutes = useMemo(() => {
    if (activeFilter === 'All') return routes;
    return routes.filter(r => r.vehicleType === activeFilter);
  }, [activeFilter, routes]);

  const handleBook = async (route, stopId) => {
    if (!window.confirm(`Reserve seat for Round ${route.currentRound || 1}?`)) return;
    
    setLoading(true);
    try {
      const { data } = await authAxios.post('/user/book-fixed-ride', { 
        templateId: route._id, 
        stopId 
      });
      if (data.success) {
        toast.success("Booking Confirmed!");
        handleSearch();
        setTimeout(() => { window.location.href = "/book-trip"; }, 1500);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Booking failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-32 font-sans text-slate-900">
      
      {/* HEADER SECTION */}
      <div className="bg-[#0F172A] text-white pt-12 pb-14 px-8 rounded-b-[4rem] shadow-2xl sticky top-0 z-20 overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 blur-[100px] rounded-full" />
        
        <div className="max-w-xl mx-auto relative space-y-6">
          <div className="flex items-center justify-between">
            <div>
                <p className="text-emerald-400 text-[10px] font-black uppercase tracking-[0.4em] mb-1">Live Fleet</p>
                <h2 className="text-3xl font-black italic tracking-tighter uppercase leading-none">Find Journey</h2>
            </div>
            <button onClick={handleSearch} className="p-4 bg-white/10 rounded-3xl active:rotate-180 transition-transform"><RotateCcw size={22} className="text-emerald-400" /></button>
          </div>
          
          <div className="relative">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
            <input 
              className="w-full p-6 pl-16 bg-white/10 border border-white/5 rounded-[2.5rem] outline-none focus:bg-white focus:text-slate-900 transition-all font-bold placeholder:text-slate-500 text-sm shadow-inner"
              placeholder="Search by area or route..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            />
            <button onClick={handleSearch} className="absolute right-3 top-1/2 -translate-y-1/2 bg-emerald-500 p-3.5 rounded-[1.8rem] text-white shadow-lg active:scale-95 transition-transform"><ArrowRight size={20}/></button>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar py-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveFilter(cat)}
                className={`whitespace-nowrap px-8 py-3.5 rounded-[1.8rem] font-black text-[10px] uppercase transition-all border-2 ${
                  activeFilter === cat 
                  ? 'bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-500/20 scale-105' 
                  : 'bg-white/5 border-white/10 text-slate-400'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* RESULTS LIST */}
      <div className="max-w-xl mx-auto px-6 mt-10 space-y-8">
        
        {loading && routes.length === 0 && (
            <div className="text-center py-20">
                <Loader2 className="animate-spin mx-auto text-emerald-500 mb-4" size={40} />
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Scanning live network...</p>
            </div>
        )}

        {!loading && filteredRoutes.length === 0 && (
            <div className="text-center py-24 bg-white rounded-[3.5rem] border-2 border-dashed border-slate-200">
                <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Navigation className="text-slate-300" size={32} />
                </div>
                <p className="font-black uppercase tracking-widest text-xs text-slate-400 px-10">No active drivers found for this search</p>
            </div>
        )}

        {filteredRoutes.map((route) => (
          <TripCard 
            key={route._id} 
            route={route} 
            onBook={handleBook} 
            loadingGlobal={loading} 
          />
        ))}
      </div>
    </div>
  );
};

export default UserRouteSearch;