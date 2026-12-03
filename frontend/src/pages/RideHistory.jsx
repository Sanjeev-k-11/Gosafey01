import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { motion } from 'framer-motion';
import { 
  Calendar, MapPin, Clock, ArrowRight, 
  CheckCircle, XCircle, ChevronRight, Navigation,
  Bike, Bus, Car, Loader2, IndianRupee
} from 'lucide-react';

const RideHistory = ({ role = "user" }) => {
  const { authAxios } = useContext(AppContext);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const endpoint = role?.toLowerCase() === "user" ? '/ride/ride-history' : '/driver/ride-history';
        const { data } = await authAxios.get(endpoint);
        if (data.success) setHistory(data.history);
      } catch (err) {
        console.error("History fetch failed");
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [role]);

  if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin text-emerald-500" size={40}/></div>;

  return (
    <div className="min-h-screen bg-slate-50 pb-20 font-sans text-slate-900">
      
      {/* Dynamic Header */}
      <div className="bg-[#101828] text-white p-8 rounded-b-[3rem] shadow-2xl">
        <h2 className="text-2xl font-black italic uppercase tracking-tighter">
          {role === "user" ? "My Journeys" : "Earnings History"}
        </h2>
        <p className="text-emerald-400 text-[10px] font-black uppercase tracking-widest mt-1">
          {history.length} Total Records Found
        </p>
      </div>

      <div className="max-w-xl mx-auto px-4 mt-6 space-y-4">
        {history.length === 0 ? (
          <div className="text-center py-20 opacity-20">
            <Navigation size={64} className="mx-auto mb-4" />
            <p className="font-black uppercase text-xs">No History Available</p>
          </div>
        ) : (
          history.map((ride) => (
            <motion.div 
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              key={ride._id} 
              className="bg-white rounded-[2.5rem] shadow-lg border border-slate-100 overflow-hidden"
            >
              {/* Top Bar: Date & Status */}
              <div className="px-6 py-4 bg-slate-50/50 border-b border-slate-100 flex justify-between items-center">
                <div className="flex items-center gap-2 text-slate-400 font-bold text-[10px] uppercase">
                  <Calendar size={12} />
                  {new Date(ride.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                </div>
                <div className={`flex items-center gap-1 px-3 py-1 rounded-full text-[9px] font-black uppercase ${ride.status === 'completed' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                  {ride.status === 'completed' ? <CheckCircle size={10}/> : <XCircle size={10}/>}
                  {ride.status}
                </div>
              </div>

              {/* Middle: Route Info */}
              <div className="p-6">
                <div className="flex justify-between items-start mb-6">
                   <div className="flex items-center gap-3">
                      <div className={`p-3 rounded-2xl ${ride.status === 'completed' ? 'bg-emerald-50 text-emerald-500' : 'bg-slate-100 text-slate-400'}`}>
                        {ride.vehicleType === 'Bike' ? <Bike size={20}/> : ride.vehicleType === 'Bus' ? <Bus size={20}/> : <Car size={20}/>}
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase leading-none mb-1">
                          {ride.isFixedRoute ? "Fixed Route Trip" : "Direct Booking"}
                        </p>
                        <h4 className="font-black text-sm text-slate-800 uppercase tracking-tight">
                          {role === "user" ? ride.driver?.fullName : ride.user?.fullName}
                        </h4>
                      </div>
                   </div>
                   <div className="text-right">
                      <p className="text-xl font-black text-slate-900 italic">₹{ride.fare}</p>
                      <p className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter">Paid via QR/Cash</p>
                   </div>
                </div>

                {/* Vertical Step View */}
                <div className="space-y-4 px-2">
                   <div className="flex items-start gap-4">
                      <div className="w-2 h-2 bg-slate-200 rounded-full mt-1.5 border border-slate-400" />
                      <div>
                         <p className="text-[9px] font-black text-slate-400 uppercase">Pickup</p>
                         <p className="text-xs font-bold text-slate-600 truncate max-w-[200px]">{ride.pickup.address}</p>
                      </div>
                   </div>
                   <div className="flex items-start gap-4">
                      <MapPin className="text-[#00B761]" size={14} />
                      <div>
                         <p className="text-[9px] font-black text-[#00B761] uppercase">Drop (Stop)</p>
                         <p className="text-xs font-black text-slate-900">{ride.drop.address.split(',')[0]}</p>
                         {ride.isFixedRoute && (
                            <p className="text-[9px] font-bold text-blue-500 mt-0.5 flex items-center gap-1 uppercase">
                               <Clock size={10}/> Reached at {new Date(ride.estimatedReachTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                            </p>
                         )}
                      </div>
                   </div>
                </div>
              </div>

              {/* Bottom: Trip Stats */}
              <div className="px-6 py-4 bg-slate-50 flex justify-around border-t border-slate-100">
                 <div className="text-center">
                    <p className="text-[8px] font-black text-slate-400 uppercase mb-0.5">Distance</p>
                    <p className="text-xs font-black text-slate-700">{ride.distanceKm} KM</p>
                 </div>
                 <div className="w-[1px] h-full bg-slate-200" />
                 <div className="text-center">
                    <p className="text-[8px] font-black text-slate-400 uppercase mb-0.5">Duration</p>
                    <p className="text-xs font-black text-slate-700">{ride.durationMin} MINS</p>
                 </div>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
};

export default RideHistory;