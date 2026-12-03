import React, { useState, useEffect, useContext } from "react";
import { motion, AnimatePresence } from "framer-motion";
// 🚨 FIXED: Added all necessary icons
import { 
  Trophy, MapPin, Medal, Crown, TrendingUp, 
  Search, Filter, Loader2, Star,
  IndianRupee, Globe, Building2, ChevronRight 
} from "lucide-react";
import { AppContext } from "../context/AppContext";
import toast from "react-hot-toast";

const AdminPayouts = () => {
  const { authAxios } = useContext(AppContext);
  const [viewType, setViewType] = useState("city"); 
  const [timeFilter, setTimeFilter] = useState("lifetime");
  const [drivers, setDrivers] = useState([]); // Default to empty array
  const [loading, setLoading] = useState(true);
  const [searchLoc, setSearchLoc] = useState("");

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      // 🚨 Ensure the URL matches your Backend Route
      const res = await authAxios.get(
        `/admin/leaderboard?type=${viewType}&search=${searchLoc}&filter=${timeFilter}`
      );
      if (res.data.success) {
        setDrivers(res.data.data || []);
      }
    } catch (e) {
      console.error("Fetch Error:", e);
      toast.error("Failed to sync leaderboard");
      setDrivers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, [viewType, timeFilter]);

  return (
    <div className="min-h-screen bg-[#050505] text-white p-6 font-sans">
      
      {/* HEADER & TIME FILTERS */}
      <header className="flex flex-col md:flex-row justify-between items-center gap-6 mb-12 pt-4">
        <div>
          <h1 className="text-3xl font-black italic uppercase tracking-tighter flex items-center gap-3">
            <Trophy className="text-amber-500" size={32} />
            Ranking <span className="text-emerald-500">Console</span>
          </h1>
          
          <div className="flex gap-2 mt-4">
             {['week', 'month', 'year', 'lifetime'].map((f) => (
               <button 
                key={f}
                onClick={() => setTimeFilter(f)}
                className={`px-4 py-1.5 rounded-lg text-[9px] font-black uppercase border transition-all ${
                    timeFilter === f 
                    ? 'bg-amber-500 border-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.3)]' 
                    : 'border-gray-800 text-gray-500 hover:text-white'
                }`}
               >
                 {f}
               </button>
             ))}
          </div>
        </div>

        {/* GEOGRAPHIC SWITCHER */}
        <div className="flex bg-[#0c0c0c] border border-gray-900 p-1.5 rounded-2xl shadow-xl">
          {[
            { id: "area", label: "Area", icon: <MapPin size={12}/> },
            { id: "city", label: "City", icon: <Building2 size={12}/> },
            { id: "state", label: "State", icon: <Globe size={12}/> }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setViewType(tab.id)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase transition-all ${
                viewType === tab.id ? "bg-emerald-500 text-black" : "text-gray-500 hover:text-white"
              }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* SEARCH BOX */}
      <div className="max-w-xl mb-12 relative group">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 group-focus-within:text-emerald-500 transition-colors" size={18} />
        <input 
          type="text" 
          placeholder={`Search ${viewType}...`}
          className="w-full bg-[#0c0c0c] border border-gray-900 rounded-2xl py-4 pl-12 pr-6 outline-none focus:border-emerald-500/50 font-bold text-sm"
          value={searchLoc}
          onChange={(e) => setSearchLoc(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && fetchLeaderboard()}
        />
      </div>

      {loading ? (
         <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Loader2 className="animate-spin text-emerald-500" size={40} />
            <p className="text-[10px] font-black uppercase text-gray-600 tracking-widest">Calculating Ranks...</p>
         </div>
      ) : (
        <div className="max-w-7xl mx-auto">
          {/* PODIUM (Top 3) */}
          <div className="grid grid-cols-1 md:grid-cols-3 items-end gap-6 mb-16 px-4">
            {/* Index 1 (Rank 2) */}
            <PodiumCard driver={drivers[1]} rank={2} color="text-gray-400" />
            
            {/* Index 0 (Rank 1) */}
            <PodiumCard driver={drivers[0]} rank={1} color="text-amber-400" isKing={true} />
            
            {/* Index 2 (Rank 3) */}
            <PodiumCard driver={drivers[2]} rank={3} color="text-orange-400" />
          </div>

          {/* TABLE LIST FOR OTHERS */}
          {drivers.length > 3 && (
            <div className="space-y-3">
               <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest mb-4 ml-2">Other Top Performers</p>
               {drivers.slice(3, 10).map((d, idx) => (
                 <div key={d._id} className="bg-[#0c0c0c] border border-gray-900 p-5 rounded-2xl flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <span className="text-gray-700 font-black italic">#{idx + 4}</span>
                        <h4 className="font-black uppercase text-sm">{d.driver?.fullName}</h4>
                    </div>
                    <div className="text-emerald-500 font-black italic">₹{d.netProfit}</div>
                 </div>
               ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* 🚨 FIXED PODIUM CARD COMPONENT */
const PodiumCard = ({ driver, rank, color, isKing }) => {
  // If no driver data for this rank, show a placeholder instead of crashing
  if (!driver) return (
    <div className="h-60 bg-gray-900/10 border border-dashed border-gray-800 rounded-[3rem] flex items-center justify-center">
        <p className="text-[10px] font-black text-gray-800 uppercase tracking-tighter">No Rank {rank}</p>
    </div>
  );

  return (
    <motion.div 
      initial={{ y: 30, opacity: 0 }} 
      animate={{ y: 0, opacity: 1 }}
      className={`relative ${isKing ? 'z-10 scale-110 mb-4 md:mb-8' : ''} flex flex-col items-center w-full`}
    >
      {isKing && <Crown className="text-amber-500 mb-2 animate-bounce" size={32} fill="currentColor" />}
      
      <div className="bg-[#0c0c0c] border border-gray-800 rounded-[3rem] p-8 text-center w-full shadow-2xl relative overflow-hidden group">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent" />
        
        <div className="w-20 h-20 rounded-full border-4 border-black mx-auto mb-4 relative shadow-xl overflow-hidden bg-gray-900">
           <img 
             src={driver.driver?.profilePhoto?.url || "https://cdn-icons-png.flaticon.com/512/149/149071.png"} 
             className="w-full h-full object-cover" 
             alt="profile" 
           />
           <div className={`absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-black border-2 border-white flex items-center justify-center text-[10px] font-black ${color}`}>
             {rank}
           </div>
        </div>

        <h3 className="text-lg font-black uppercase italic tracking-tighter truncate">{driver.driver?.fullName}</h3>
        
        <div className="mt-4">
            <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest mb-1">Net Earnings</p>
            <h2 className="text-4xl font-black italic text-white tracking-tighter">₹{driver.netProfit}</h2>
        </div>

        {/* GROSS / FEES LABELS */}
        <div className="flex flex-wrap justify-center gap-2 mt-6">
            <div className="bg-emerald-500/5 border border-emerald-500/10 px-3 py-1 rounded-full">
                <span className="text-[7px] font-black text-emerald-500 uppercase tracking-tighter">Gross: ₹{driver.totalGross}</span>
            </div>
            <div className="bg-red-500/5 border border-red-500/10 px-3 py-1 rounded-full">
                <span className="text-[7px] font-black text-red-500 uppercase tracking-tighter">Fees: -₹{driver.totalFees}</span>
            </div>
        </div>

        <div className="flex justify-around mt-8 border-t border-gray-900 pt-6">
            <div>
                <p className="text-[7px] font-black text-gray-600 uppercase">Rides</p>
                <p className="font-black italic text-xs">{driver.rideCount}</p>
            </div>
            <div className="w-[1px] h-4 bg-gray-800"></div>
            <div>
                <p className="text-[7px] font-black text-gray-600 uppercase">Rating</p>
                <div className="flex items-center gap-0.5 text-amber-500 font-black text-xs">
                    4.9 <Star size={8} fill="currentColor" />
                </div>
            </div>
        </div>
      </div>
    </motion.div>
  );
};

export default AdminPayouts;