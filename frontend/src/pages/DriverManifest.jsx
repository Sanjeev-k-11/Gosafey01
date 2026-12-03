import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import { 
  Phone, Navigation, Loader2, UserCircle, Wallet, Banknote, 
  CreditCard, CheckCircle2, Users, Zap, Percent, Search,
  ChevronDown, ArrowUpRight, ShieldCheck, IndianRupee, TrendingUp
} from 'lucide-react';
import { toast } from 'react-hot-toast';

const DriverManifest = () => {
  const { authAxios, driver, setDriver } = useContext(AppContext);
  
  const [stats, setStats] = useState({ 
    earnings: { today: 0, monthly: 0 },
    rides: { today: 0, monthly: 0 } 
  });
  const [manifest, setManifest] = useState([]);
  const [globalRate, setGlobalRate] = useState(25); 
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedRoutes, setExpandedRoutes] = useState({});
  const [settleModal, setSettleModal] = useState({ show: false, ride: null, processing: false });

  const fetchData = async () => {
    try {
      const [mRes, sRes] = await Promise.all([
        authAxios.get('/driver/trip-manifest'),
        authAxios.get('/driver/income-stats') 
      ]);
      if (mRes.data.success) {
        setManifest(mRes.data.manifest);
        if (mRes.data.globalCommission !== undefined) setGlobalRate(mRes.data.globalCommission);
      }
      if (sRes.data.success) setStats(sRes.data.stats);
    } catch (err) { 
        console.error("Sync Error:", err); 
    } finally { 
        setLoading(false); 
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 20000);
    return () => clearInterval(interval);
  }, []);

  const processSettlement = async (method) => {
    const ride = settleModal.ride;
    if(!ride) return;

    const commission = Math.round(ride.fare * (globalRate / 100));

    if (method === 'cash' && (driver?.walletBalance < commission)) {
      return toast.error(`Insufficient credits! Need ₹${commission} for platform fee.`);
    }

    setSettleModal(prev => ({ ...prev, processing: true }));
    try {
      const res = await authAxios.post("/payouts/finalize-payment", {
        rideId: ride._id, paymentMethod: method, amount: ride.fare
      });
      if (res.data.success) {
        toast.success("Transaction Secured");
        setDriver(prev => ({ ...prev, walletBalance: res.data.walletBalance }));
        setSettleModal({ show: false, ride: null, processing: false });
        fetchData();
      }
    } catch (error) {
      toast.error("Process Failed");
      setSettleModal(prev => ({ ...prev, processing: false }));
    }
  };

  if (loading) return (
    <div className="h-screen w-full flex flex-col items-center justify-center bg-[#0F172A]">
      <Loader2 className="animate-spin text-emerald-400 mb-4" size={48} strokeWidth={1} />
      <p className="text-[10px] font-black uppercase tracking-[0.4em] text-emerald-500/40">Syncing manifest...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 pb-32">
      {/* HEADER SECTION */}
      <div className="bg-slate-900 pt-16 pb-24 px-6 rounded-b-[4rem] shadow-2xl">
        <div className="max-w-7xl mx-auto">
          <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-8">
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500/60">Live Grid Console</span>
              </div>
              <h1 className="text-6xl font-black tracking-tighter text-white italic uppercase leading-none">
                Fleet<br/><span className="text-emerald-400">Manifest.</span>
              </h1>
            </motion.div>

            <div className="flex gap-4">
                <div className="bg-white/10 backdrop-blur-md p-6 rounded-[2.5rem] border border-white/10 min-w-[160px]">
                    <p className="text-[9px] font-black text-slate-400 uppercase mb-2 tracking-widest">Today's Profit</p>
                    <p className="text-3xl font-black text-white italic tracking-tighter">₹{stats.earnings?.today?.toLocaleString()}</p>
                </div>
                <div className="bg-emerald-500 p-6 rounded-[2.5rem] shadow-xl shadow-emerald-500/20 min-w-[160px]">
                    <p className="text-[9px] font-black text-emerald-900 uppercase mb-2 tracking-widest">Wallet Credits</p>
                    <p className="text-3xl font-black text-white italic tracking-tighter">₹{driver?.walletBalance?.toLocaleString()}</p>
                </div>
            </div>
          </header>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 -mt-12">
        {/* SEARCH & RATE INFO */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
            <div className="lg:col-span-2 relative">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input 
                  className="w-full bg-white border-none py-6 pl-16 pr-8 rounded-[2rem] shadow-xl shadow-slate-200/50 outline-none font-bold text-slate-600 placeholder:text-slate-300"
                  placeholder="Search passenger name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>
            <div className="bg-white p-6 rounded-[2rem] shadow-xl shadow-slate-200/50 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                        <Percent size={18} />
                    </div>
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Current Rate</p>
                </div>
                <p className="text-xl font-black italic">{globalRate}%</p>
            </div>
        </div>

        {/* MANIFEST LIST */}
        <LayoutGroup>
          <div className="space-y-6">
            {manifest.map((route) => {
                  const passengers = (route.passengers || []).filter(p => 
                    (p.user?.fullName || "").toLowerCase().includes(searchQuery.toLowerCase()) &&
                    p.status !== 'completed' && p.status !== 'cancelled'
                  );
                  const isOpen = expandedRoutes[route._id];
                  if (passengers.length === 0 && searchQuery) return null;

                  return (
                    <motion.div layout key={route._id} className={`bg-white rounded-[3rem] border transition-all ${isOpen ? 'shadow-2xl border-emerald-100 ring-8 ring-emerald-500/5' : 'border-slate-100 shadow-sm'}`}>
                      <div onClick={() => setExpandedRoutes(p => ({...p, [route._id]: !isOpen}))} className="p-8 cursor-pointer flex justify-between items-center group">
                        <div className="flex items-center gap-6">
                          <div className="w-20 h-20 rounded-[2.2rem] bg-slate-900 flex items-center justify-center text-emerald-400 transition-transform group-hover:scale-110">
                            <Navigation size={32} />
                          </div>
                          <div>
                            <h3 className="text-2xl font-black italic uppercase tracking-tighter text-slate-900">{route.routeName}</h3>
                            <div className="flex items-center gap-3 mt-1">
                                <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[8px] font-black uppercase tracking-widest">
                                    {passengers.length} Drops Pending
                                </span>
                            </div>
                          </div>
                        </div>
                        <div className={`p-4 rounded-full transition-all ${isOpen ? 'bg-slate-900 text-white rotate-180' : 'bg-slate-50 text-slate-300'}`}>
                            <ChevronDown size={24} />
                        </div>
                      </div>

                      <AnimatePresence>
                        {isOpen && (
                          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="px-8 pb-10 space-y-4 border-t border-slate-50 pt-8">
                            {passengers.length > 0 ? passengers.map((ride) => (
                              <div key={ride._id} className="p-6 bg-slate-50/50 rounded-[2.5rem] border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-6 hover:bg-white hover:shadow-xl transition-all">
                                <div className="flex items-center gap-6">
                                  <div className="w-16 h-16 rounded-[1.5rem] bg-white border p-1 shadow-sm">
                                      {ride.user?.profilePhoto ? <img src={ride.user.profilePhoto} className="w-full h-full object-cover rounded-[1.2rem]"/> : <UserCircle size={54} className="text-slate-200"/>}
                                  </div>
                                  <div>
                                    <p className="font-black text-slate-900 text-xl italic uppercase tracking-tight">{ride.user?.fullName}</p>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Platform Fee Applied: {globalRate}%</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-8">
                                    <div className="text-right">
                                        <p className="text-[9px] font-black text-slate-300 uppercase mb-1">Total Fare</p>
                                        <p className="text-xl font-black text-slate-900 italic">₹{ride.fare}</p>
                                    </div>
                                    <button 
                                        onClick={() => handleConfirmDrop(ride)}
                                        className="px-8 py-4 bg-slate-900 text-white rounded-[1.5rem] font-black text-[10px] uppercase tracking-[0.2em] shadow-lg shadow-slate-200 hover:bg-emerald-600 hover:shadow-emerald-100 transition-all active:scale-95"
                                    >
                                        Drop User
                                    </button>
                                </div>
                              </div>
                            )) : (
                                <div className="py-12 text-center opacity-30 italic font-bold uppercase tracking-widest text-slate-400">Station Empty</div>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
              })
            }
          </div>
        </LayoutGroup>
      </div>

      {/* SETTLEMENT MODAL */}
      <AnimatePresence>
        {settleModal.show && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 bg-slate-900/90 backdrop-blur-xl" onClick={() => setSettleModal({ show: false, ride: null })} />
            <motion.div initial={{ scale: 0.9, y: 40 }} animate={{ scale: 1, y: 0 }} className="relative bg-white w-full max-w-lg rounded-[4rem] overflow-hidden shadow-2xl">
              <div className="p-12">
                <div className="flex flex-col items-center text-center mb-10">
                    <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-[2.5rem] flex items-center justify-center mb-6">
                        <IndianRupee size={32} />
                    </div>
                    <h3 className="text-3xl font-black text-slate-900 italic uppercase tracking-tighter">Settlement Detail</h3>
                    <p className="text-slate-400 font-medium text-xs mt-2">Passenger: {settleModal.ride?.user?.fullName}</p>
                </div>

                {/* FINANCIAL BREAKDOWN BOX */}
                <div className="bg-slate-900 rounded-[3rem] p-10 shadow-2xl shadow-emerald-900/20 text-white">
                    <div className="flex justify-between items-center mb-8 border-b border-white/10 pb-6">
                        <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Collected From User</p>
                        <p className="text-2xl font-black italic">₹{settleModal.ride?.fare}</p>
                    </div>

                    <div className="space-y-4 mb-10">
                        <div className="flex justify-between items-center opacity-60">
                            <div className="flex items-center gap-2">
                                <Percent size={12} className="text-emerald-400" />
                                <p className="text-[10px] font-black uppercase tracking-widest">Platform Fee ({globalRate}%)</p>
                            </div>
                            <p className="text-sm font-black italic text-red-400">- ₹{Math.round(settleModal.ride?.fare * (globalRate/100))}</p>
                        </div>
                    </div>

                    <div className="bg-white/5 p-6 rounded-[2rem] border border-white/5 flex flex-col items-center">
                        <p className="text-[9px] font-black text-emerald-400 uppercase tracking-[0.4em] mb-3">Your Net Earning</p>
                        <div className="flex items-center justify-center gap-2">
                            <span className="text-5xl font-black italic text-emerald-400 tracking-tighter">
                                ₹{Math.round(settleModal.ride?.fare - (settleModal.ride?.fare * (globalRate/100)))}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-8">
                    <button onClick={() => processSettlement('cash')} disabled={settleModal.processing} className="group flex flex-col items-center gap-3 p-8 rounded-[2.5rem] bg-slate-50 border-2 border-transparent hover:border-emerald-500 hover:bg-white transition-all">
                        <Banknote className="text-slate-400 group-hover:text-emerald-500" size={28} />
                        <span className="font-black uppercase text-[10px] tracking-widest text-slate-900">Cash Payout</span>
                    </button>
                    <button onClick={() => processSettlement('qr')} disabled={settleModal.processing} className="group flex flex-col items-center gap-3 p-8 rounded-[2.5rem] bg-slate-50 border-2 border-transparent hover:border-blue-500 hover:bg-white transition-all">
                        <CreditCard className="text-slate-400 group-hover:text-blue-500" size={28} />
                        <span className="font-black uppercase text-[10px] tracking-widest text-slate-900">Digital Pay</span>
                    </button>
                </div>

                <button onClick={() => setSettleModal({ show: false, ride: null })} className="w-full mt-8 py-2 text-slate-400 font-black text-[9px] uppercase tracking-widest">Close Transaction</button>
              </div>
              
              {settleModal.processing && (
                <div className="absolute inset-0 bg-white/80 backdrop-blur-md flex flex-col items-center justify-center">
                    <Loader2 className="animate-spin text-emerald-500 mb-4" size={48} />
                    <p className="font-black text-[11px] uppercase tracking-widest">Processing Transaction...</p>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );

  function handleConfirmDrop(ride) {
    setSettleModal({ show: true, ride: ride, processing: false });
  }
};

export default DriverManifest;