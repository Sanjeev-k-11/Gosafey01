import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, Truck, IndianRupee, MapPin, Loader2, Navigation, 
  ChevronDown, Search, ChevronLeft, ChevronRight, 
  Percent, Phone, Edit2, Save, X, Star, Bike, Car, Bus, 
  LayoutGrid, ShieldCheck, Ban, ArrowUpRight, Activity, 
  ExternalLink, CheckCircle2
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminMasterFleet = () => {
  const { authAxios } = useContext(AppContext);
  const [loading, setLoading] = useState(true);
  const [manifests, setManifests] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState('All');

  // COMMISSION STATE
  const [commissionRate, setCommissionRate] = useState(25);
  const [vehicleCommissions, setVehicleCommissions] = useState({ Bike: 25, Auto: 25, Cab: 25, Bus: 25 });
  const [isEditingRate, setIsEditingRate] = useState(false);
  const [newRateInput, setNewRateInput] = useState(25);
  const [newVehicleRates, setNewVehicleRates] = useState({ Bike: 25, Auto: 25, Cab: 25, Bus: 25 });

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const fetchMasterData = async () => {
    try {
      const { data } = await authAxios.get('/admin/master-manifest');
      if (data.success) {
        setManifests(data.manifest || []);
        if (data.currentCommission !== undefined) {
            setCommissionRate(data.currentCommission);
            setNewRateInput(data.currentCommission);
        }
        if (data.vehicleCommissions) {
            setVehicleCommissions(data.vehicleCommissions);
            setNewVehicleRates(data.vehicleCommissions);
        }
      }
    } catch (err) {
      toast.error("Network sync failed");
    } finally { setLoading(false); }
  };

  useEffect(() => {
    fetchMasterData();
    const interval = setInterval(fetchMasterData, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleUpdateCommission = async () => {
    if (newRateInput < 0 || newRateInput > 100) return toast.error("Invalid Global Rate");
    for (const v of ["Bike", "Auto", "Cab", "Bus"]) {
      const val = Number(newVehicleRates[v]);
      if (Number.isNaN(val) || val < 0 || val > 100) {
        return toast.error(`Invalid ${v} Rate`);
      }
    }
    try {
      const { data } = await authAxios.post('/admin/update-settings', {
        commissionRate: newRateInput,
        vehicleCommissions: newVehicleRates
      });
      if (data.success) {
        setCommissionRate(newRateInput);
        setVehicleCommissions(newVehicleRates);
        setIsEditingRate(false);
        toast.success(`Commission updated! Bus: ${newVehicleRates.Bus}%, Cab: ${newVehicleRates.Cab}% (New rides only)`);
        fetchMasterData();
      }
    } catch (err) { toast.error("Update failed"); }
  };

  const filtered = manifests.filter(m => {
    const matchesSearch = m.routeName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         m.driver?.fullName?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesVehicle = selectedVehicle === 'All' || m.vehicleType === selectedVehicle;
    return matchesSearch && matchesVehicle;
  });

  const currentItems = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.ceil(filtered.length / itemsPerPage);

  // FIX: Summing up the locked adminCommission from backend instead of local calculation
  const getVehicleStats = (type) => {
    const group = manifests.filter(m => m.vehicleType === type);
    const revenue = group.reduce((acc, curr) => acc + (curr.grossRevenue || 0), 0);
    const profit = group.reduce((acc, curr) => acc + (curr.adminCommission || 0), 0);
    return { count: group.length, profit };
  };

  // Total Global Profit calculation based on backend results
  const totalGlobalProfit = manifests.reduce((acc, curr) => acc + (curr.adminCommission || 0), 0);

  if (loading) return (
    <div className="h-screen flex flex-col items-center justify-center bg-white">
      <Loader2 className="animate-spin text-indigo-600 mb-4" size={48} />
      <p className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-400">Initializing Master Grid</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans pb-32">
      
      {/* HEADER */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-100 px-6 py-8 md:px-12">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">System Live</span>
            </div>
            <h1 className="text-5xl font-black tracking-tighter italic uppercase">Master <span className="text-indigo-600">Fleet</span></h1>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-600 transition-colors" size={18} />
              <input 
                placeholder="Search Operator or Route..." 
                className="pl-12 pr-6 py-4 bg-slate-50 border border-slate-100 rounded-[1.8rem] text-sm font-bold outline-none focus:bg-white focus:ring-4 focus:ring-indigo-500/5 transition-all w-full md:w-80" 
                value={searchQuery} 
                onChange={(e) => setSearchQuery(e.target.value)} 
              />
            </div>
            <div className="px-8 py-4 bg-slate-900 text-white rounded-[1.8rem] shadow-2xl shadow-indigo-100 flex items-center gap-4">
                <Activity size={20} className="text-indigo-400"/>
                <div>
                    <p className="text-[8px] font-black uppercase opacity-50 tracking-widest">Global Earnings (Locked)</p>
                    <p className="text-xl font-black italic tracking-tighter">₹{totalGlobalProfit.toLocaleString()}</p>
                </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 md:px-12 mt-12">
        
        {/* VEHICLE TABS */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-12">
          <VehicleTab label="Overview" active={selectedVehicle === 'All'} onClick={() => setSelectedVehicle('All')} icon={<LayoutGrid size={20}/>} />
          <VehicleTab label="Bikes" active={selectedVehicle === 'Bike'} onClick={() => setSelectedVehicle('Bike')} icon={<Bike size={20}/>} stats={getVehicleStats('Bike')} />
          <VehicleTab label="Autos" active={selectedVehicle === 'Auto'} onClick={() => setSelectedVehicle('Auto')} icon={<Truck size={20}/>} stats={getVehicleStats('Auto')} />
          <VehicleTab label="Cabs" active={selectedVehicle === 'Cab'} onClick={() => setSelectedVehicle('Cab')} icon={<Car size={20}/>} stats={getVehicleStats('Cab')} />
          <VehicleTab label="Buses" active={selectedVehicle === 'Bus'} onClick={() => setSelectedVehicle('Bus')} icon={<Bus size={20}/>} stats={getVehicleStats('Bus')} />
        </div>

        {/* COMMISSION EDIT BAR */}
        <div className="mb-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-indigo-50/50 p-6 rounded-[2rem] border border-indigo-100/50">
           <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
                  <Percent size={18} />
              </div>
              <div>
                <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Platform Fee (Active Now)</p>
                <p className="text-sm font-black text-slate-800 uppercase italic">
                  Global: {commissionRate}% • Bike: {vehicleCommissions.Bike}% • Auto: {vehicleCommissions.Auto}% • Cab: {vehicleCommissions.Cab}% • Bus: {vehicleCommissions.Bus}%
                </p>
              </div>
           </div>
           
           <div className="flex items-center gap-3">
              <AnimatePresence mode="wait">
                {!isEditingRate ? (
                  <button onClick={() => setIsEditingRate(true)} className="flex items-center gap-2 px-6 py-3 bg-white rounded-2xl shadow-sm border border-indigo-100 text-[10px] font-black text-indigo-600 uppercase hover:bg-indigo-600 hover:text-white transition-all">
                    <Edit2 size={12}/> Change Rate
                  </button>
                ) : (
                  <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-wrap items-center gap-2 bg-white p-3 rounded-2xl border border-indigo-200 shadow-xl">
                    <label className="flex items-center gap-1 text-[10px] font-black text-slate-500 uppercase px-2">
                      Global
                      <input type="number" className="w-14 pl-2 text-sm font-black text-slate-900 outline-none border-b border-slate-200" value={Number.isNaN(newRateInput) ? '' : newRateInput} onChange={(e) => { const val = parseInt(e.target.value, 10); setNewRateInput(Number.isNaN(val) ? 0 : val); }} autoFocus />%
                    </label>
                    {["Bike", "Auto", "Cab", "Bus"].map((v) => (
                      <label key={v} className="flex items-center gap-1 text-[10px] font-black text-indigo-600 uppercase px-2">
                        {v}
                        <input
                          type="number"
                          className="w-14 pl-2 text-sm font-black text-slate-900 outline-none border-b border-indigo-200"
                          value={Number.isNaN(newVehicleRates[v]) ? '' : newVehicleRates[v]}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10);
                            setNewVehicleRates((prev) => ({ ...prev, [v]: Number.isNaN(val) ? 0 : val }));
                          }}
                        />%
                      </label>
                    ))}
                    <button onClick={handleUpdateCommission} className="p-3 bg-indigo-600 text-white rounded-xl shadow-lg"><Save size={14}/></button>
                    <button onClick={() => setIsEditingRate(false)} className="p-3 text-slate-400"><X size={14}/></button>
                  </motion.div>
                )}
              </AnimatePresence>
           </div>
        </div>

        {/* MASTER LIST */}
        <div className="space-y-6">
          {currentItems.length === 0 ? (
            <div className="py-32 text-center border-2 border-dashed border-slate-100 rounded-[3rem]">
                <Users size={48} className="mx-auto text-slate-200 mb-4" />
                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">No matching routes</p>
            </div>
          ) : currentItems.map((route) => {
            const isExpanded = expandedId === route._id;
            const revenue = route.grossRevenue;
            // FIX: Use backend profit which accounts for different rates over time
            const profit = route.adminCommission; 

            return (
              <motion.div layout key={route._id} className={`bg-white border transition-all duration-500 rounded-[2.5rem] overflow-hidden ${isExpanded ? 'border-indigo-200 shadow-2xl ring-8 ring-indigo-500/5' : 'border-slate-100 hover:border-slate-300 shadow-sm'}`}>
                
                {/* COMPACT VIEW */}
                <div onClick={() => setExpandedId(isExpanded ? null : route._id)} className="p-8 cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-10">
                  <div className="flex items-center gap-8">
                    <div className={`w-20 h-20 rounded-3xl flex items-center justify-center transition-all ${route.isLive ? 'bg-emerald-500 text-white shadow-xl shadow-emerald-200' : 'bg-slate-50 text-slate-300'}`}>
                      {route.vehicleType === 'Bike' ? <Bike size={32}/> : route.vehicleType === 'Bus' ? <Bus size={32}/> : <Car size={32}/>}
                    </div>
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="text-2xl font-black italic uppercase tracking-tighter text-slate-900">{route.routeName}</h3>
                        <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest ${route.isLive ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                           {route.isLive ? 'Online' : 'Offline'}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        <span>{route.driver?.fullName}</span>
                        <span className="w-1 h-1 bg-slate-200 rounded-full"></span>
                        <span className="text-indigo-500">{route.vehicleType} Fleet</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-16">
                     <div className="text-right">
                        <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest mb-1">Total Yield</p>
                        <p className="text-2xl font-black text-slate-900 italic tracking-tighter">₹{revenue.toLocaleString()}</p>
                     </div>
                     <div className="text-right">
                        <div className="flex items-center justify-end gap-2 mb-1">
                           <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Admin Profit</p>
                           {/* Hint that this is history-based */}
                           <Activity size={10} className="text-indigo-300" />
                        </div>
                        <p className="text-2xl font-black text-indigo-600 italic tracking-tighter">₹{profit.toLocaleString()}</p>
                     </div>
                     <div className={`p-4 rounded-full transition-all ${isExpanded ? 'bg-indigo-50 text-indigo-600 rotate-180' : 'bg-slate-50 text-slate-300'}`}>
                        <ChevronDown size={24}/>
                     </div>
                  </div>
                </div>

                {/* EXPANDED VIEW */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="px-10 pb-12 pt-4 border-t border-slate-50 bg-slate-50/20">
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mt-6">
                        
                        {/* OPERATOR INFO */}
                        <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm">
                           <div className="flex items-center justify-between mb-8">
                                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                                    <ShieldCheck size={14} className="text-indigo-600" /> Driver Profile
                                </h4>
                           </div>

                           <div className="flex items-center gap-6 mb-10">
                              <div className="w-24 h-24 rounded-[2rem] bg-slate-100 border-4 border-white shadow-xl overflow-hidden">
                                  {(route.driver?.profilePhoto?.url || typeof route.driver?.profilePhoto === 'string') ? <img src={route.driver.profilePhoto?.url || route.driver.profilePhoto} className="w-full h-full object-cover"/> : <Users className="w-full h-full p-6 text-slate-200"/>}
                              </div>
                              <div>
                                 <p className="text-xl font-black italic uppercase text-slate-900 tracking-tight">{route.driver?.fullName}</p>
                                 <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{route.driver?.phone}</p>
                                 <div className="flex gap-2 mt-4">
                                     <button className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-[9px] font-black uppercase tracking-widest shadow-lg">History</button>
                                 </div>
                              </div>
                           </div>

                           <div className="grid grid-cols-2 gap-4">
                               <InfoBlock label="Vehicle" val={route.driver?.vehicle?.model || 'Elite'} />
                               <InfoBlock label="Plate" val={route.driver?.vehicle?.plateNumber || 'T-00'} />
                           </div>
                        </div>

                        {/* PASSENGER MANIFEST */}
                        <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col">
                           <div className="flex items-center justify-between mb-8">
                               <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                                   <Users size={14} className="text-indigo-600" /> Manifest Details
                               </h4>
                               <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full uppercase">{route.passengers.length} Total Rides</span>
                           </div>

                           <div className="space-y-3 max-h-[320px] overflow-y-auto pr-3 custom-scrollbar">
                              {route.passengers.length > 0 ? route.passengers.map((p, idx) => (
                                <div key={idx} className="p-4 bg-slate-50/50 border border-slate-50 rounded-2xl flex items-center justify-between group hover:bg-indigo-50/50 transition-all">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-slate-400">
                                            <Users size={18}/>
                                        </div>
                                        <div>
                                            <p className="text-xs font-black text-slate-800 uppercase italic">{p.user?.fullName}</p>
                                            <p className="text-[8px] font-bold text-slate-400 flex items-center gap-1 uppercase">
                                                Rate Applied: {p.commissionRateApplied || commissionRate}%
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-black text-slate-900 italic tracking-tighter">₹{p.fare}</p>
                                        <p className="text-[8px] font-black text-emerald-500 uppercase mt-0.5">
                                            +₹{p.adminCommissionEarned || Math.round(p.fare * (commissionRate/100))}
                                        </p>
                                    </div>
                                </div>
                              )) : (
                                <div className="flex-1 flex flex-col items-center justify-center opacity-30 py-12">
                                    <Ban size={32} />
                                    <p className="text-[10px] font-black uppercase mt-2">No Transactions</p>
                                </div>
                              )}
                           </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>

        {/* PAGINATION */}
        {totalPages > 1 && (
            <div className="mt-20 flex items-center justify-center gap-4">
                <button onClick={() => setCurrentPage(p => Math.max(1, p-1))} className="p-4 bg-white rounded-2xl border border-slate-100 text-slate-400 hover:text-indigo-600 shadow-sm transition-all"><ChevronLeft size={20}/></button>
                <div className="flex gap-2">
                    {[...Array(totalPages)].map((_, i) => (
                        <button key={i} onClick={() => setCurrentPage(i+1)} className={`w-12 h-12 rounded-2xl text-xs font-black transition-all ${currentPage === i+1 ? 'bg-slate-900 text-white shadow-xl scale-110' : 'bg-white text-slate-400 border border-slate-100'}`}>{i + 1}</button>
                    ))}
                </div>
                <button onClick={() => setCurrentPage(p => Math.min(totalPages, p+1))} className="p-4 bg-white rounded-2xl border border-slate-100 text-slate-400 hover:text-indigo-600 shadow-sm transition-all"><ChevronRight size={20}/></button>
            </div>
        )}
      </div>
    </div>
  );
};

// HELPER COMPONENTS
const VehicleTab = ({ label, active, onClick, icon, stats }) => (
    <button 
        onClick={onClick}
        className={`p-6 rounded-[2.5rem] border transition-all flex flex-col gap-4 text-left group ${active ? 'bg-indigo-600 border-indigo-600 text-white shadow-2xl shadow-indigo-200' : 'bg-white border-slate-100 text-slate-400 hover:border-slate-300'}`}
    >
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${active ? 'bg-white/20' : 'bg-slate-50 group-hover:bg-indigo-50'}`}>
            {icon}
        </div>
        <div>
            <p className="text-[10px] font-black uppercase tracking-widest mb-1">{label}</p>
            {stats && (
                <div>
                    <p className={`text-lg font-black italic tracking-tighter ${active ? 'text-white' : 'text-slate-900'}`}>₹{stats.profit.toLocaleString()}</p>
                    <p className={`text-[8px] font-bold uppercase opacity-60`}>{stats.count} Routes</p>
                </div>
            )}
        </div>
    </button>
);

const InfoBlock = ({ label, val }) => (
    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100/50">
        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
        <p className="text-xs font-bold text-slate-700 uppercase">{val}</p>
    </div>
);

export default AdminMasterFleet;