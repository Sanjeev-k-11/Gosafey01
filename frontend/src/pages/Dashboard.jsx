import React, { useContext, useEffect, useState, useCallback } from 'react';
import { AppContext } from '../context/AppContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bike, MapPin, Clock, Leaf,
  ChevronRight, ArrowUpRight, TrendingUp,
  User, ShieldCheck, LogOut, Loader2, Navigation,
  Zap, Package, Truck, Gift, Info, Wallet
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Bus } from "lucide-react";
import ExternalLinksCard from './setting/ExternalLinksCard';

const Dashboard = () => {
  const { user, authAxios, logout, isAuthLoading } = useContext(AppContext);
  const [stats, setStats] = useState(null);
  const [activeRide, setActiveRide] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const fetchDashboardData = useCallback(async () => {
    try {
      const [statsRes, activeRideRes] = await Promise.all([
        authAxios.get('/ride/dashboard-stats').catch(() => ({ data: { success: false } })),
        authAxios.get('/ride/current-active-user').catch(() => ({ data: { success: false } }))
      ]);
      if (statsRes.data.success) setStats(statsRes.data.data);
      if (activeRideRes.data.success && activeRideRes.data.ride) setActiveRide(activeRideRes.data.ride);
    } catch (err) {
      console.error("Dashboard Sync Error:", err);
    } finally {
      setLoading(false);
    }
  }, [authAxios]);

  useEffect(() => {
  if (!user) return;

  setLoading(true);
  fetchDashboardData();
}, [user, fetchDashboardData]);

  if (isAuthLoading || !user) {
    return (
      <div className="h-screen bg-white flex flex-col items-center justify-center gap-4">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-slate-100 border-t-amber-500 rounded-full animate-spin" />
          <Bike className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-amber-500" size={20} />
        </div>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Authenticating...</p>
      </div>
    );
  }

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  };

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-slate-900 pb-32 font-sans">
      {/* Decorative Gradients */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute top-[-10%] left-[-20%] w-[600px] h-[600px] bg-amber-200/20 blur-[140px] rounded-full" />
        <div className="absolute top-[20%] right-[-10%] w-[400px] h-[400px] bg-indigo-200/20 blur-[120px] rounded-full" />
      </div>

      <div className="max-w-7xl mx-auto px-6 pt-10 space-y-10">

        {/* --- HERO HEADER --- */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-1">
            <motion.p
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              className="text-[11px] font-black text-amber-600 uppercase tracking-[0.3em] mb-2"
            >
              {getGreeting()}
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
              className="text-5xl font-black tracking-tighter text-slate-900 leading-none"
            >
              Hi, {user?.fullName ? user.fullName.split(' ')[0] : 'User'}<span className="text-amber-500">.</span>
            </motion.h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-sm">
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Wallet Balance</p>
              <p className="text-lg font-black text-slate-900 leading-none">₹{user?.walletBalance ?? 0}</p>
            </div>
            <div onClick={() => navigate("/wallet")}
              className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center text-emerald-500 shadow-lg cursor-pointer hover:scale-105 transition-transform"
            >
              <Wallet size={24} />
            </div>
            <div onClick={() => navigate('/profile')} className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center text-amber-500 shadow-lg">
              <User size={24} />
            </div>


          </div>
        </header>

 <AnimatePresence>
          {activeRide && (
            <motion.div
              initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
              onClick={() => navigate('/bookride')}
              className="bg-slate-900 rounded-[2.5rem] p-6 text-white flex items-center justify-between border border-slate-800 shadow-2xl cursor-pointer group hover:bg-slate-800 transition-colors"
            >
              <div className="flex items-center gap-5">
                <div className="relative">
                  <div className="w-14 h-14 bg-amber-500 rounded-2xl flex items-center justify-center text-slate-900">
                    <Navigation size={28} className="animate-pulse" />
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-2 h-2 bg-emerald-500 rounded-full animate-ping" />
                    <p className="text-[10px] font-black text-amber-400 uppercase tracking-widest">Active Ride</p>
                  </div>
                  <p className="text-lg font-bold">Heading to {activeRide.drop?.address?.split(',')[0]}</p>
                </div>
              </div>
              <ChevronRight className="text-slate-500 group-hover:text-white transition-colors" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* --- MAIN ACTION HUB --- */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Book Ride Action */}
          <motion.button
            whileHover={{ y: -5 }} whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/bookride')}
            className="relative group h-48 rounded-[2.5rem] overflow-hidden shadow-2xl shadow-amber-900/10"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-amber-400 to-orange-500" />
            <div className="absolute right-[-20px] bottom-[-20px] opacity-20 group-hover:scale-110 transition-transform duration-700 text-white">
              <Bike size={200} strokeWidth={1} />
            </div>
            <div className="relative h-full p-8 flex flex-col justify-between text-left">
              <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center text-white">
                <Bike size={28} />
              </div>
              <div>
                <h3 className="text-3xl font-black text-white leading-none mb-2">Book a Ride</h3>
                <p className="text-white/80 text-[10px] font-bold uppercase tracking-widest">Instant pickup • Best Prices</p>
              </div>
            </div>
          </motion.button>

          {/* Book Parcel Action (NEW) */}
          <motion.button
            whileHover={{ y: -5 }} whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/parcel/page')}
            className="relative group h-48 rounded-[2.5rem] overflow-hidden shadow-2xl shadow-indigo-900/10"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-600 to-violet-700" />
            <div className="absolute right-[-20px] bottom-[-20px] opacity-20 group-hover:scale-110 transition-transform duration-700 text-white">
              <Package size={200} strokeWidth={1} />
            </div>
            <div className="relative h-full p-8 flex flex-col justify-between text-left">
              <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center text-white">
                <Truck size={28} />
              </div>
              <div>
                <h3 className="text-3xl font-black text-white leading-none mb-2">Send Parcel</h3>
                <p className="text-white/80 text-[10px] font-bold uppercase tracking-widest">Doorstep delivery • Real-time tracking</p>
              </div>
            </div>
          </motion.button>


          <motion.button
            whileHover={{ y: -5 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/ridetrip')}
            className="relative group h-48 rounded-[2.5rem] overflow-hidden shadow-2xl shadow-emerald-900/10"
          >
            {/* Background */}
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-600 to-teal-700" />

            {/* Big Background Icon */}
            <div className="absolute right-[-20px] bottom-[-20px] opacity-20 group-hover:scale-110 transition-transform duration-700 text-white">
              <Bus size={220} strokeWidth={1} />
            </div>

            {/* Content */}
            <div className="relative h-full p-8 flex flex-col justify-between text-left">
              <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center text-white">
                <Bus size={28} />
              </div>

              <div>
                <h3 className="text-3xl font-black text-white leading-none mb-2">
                  Book Bus
                </h3>
                <p className="text-white/80 text-[10px] font-bold uppercase tracking-widest">
                  Intercity routes • Live tracking • Easy seats
                </p>
              </div>
            </div>
          </motion.button>

        </section>

        
        {/* --- STATS GRID --- */}
        <div className="grid grid-cols-3 gap-4 md:gap-8">
          <MiniStat icon={Bike} label="Rides" value={stats?.totalRides || 0} color="amber" />
          <MiniStat icon={TrendingUp} label="Kms" value={(stats?.totalDistance || 0).toFixed(1)} color="blue" />
          <MiniStat icon={Leaf} label="CO2 Save" value={`${((stats?.totalDistance || 0) * 0.12).toFixed(1)}kg`} color="emerald" />
        </div>

        {/* --- TWO COLUMN CONTENT --- */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">

          {/* Recent History */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between px-2">
              <h2 className="text-[11px] font-black uppercase tracking-[0.3em] text-slate-400">Recent Voyages</h2>
              <button onClick={() => navigate('/myridehist')} className="text-[10px] font-black text-amber-600 uppercase tracking-widest hover:underline">View All</button>
            </div>

            <div className="bg-white/50 backdrop-blur-md rounded-[3rem] border border-white shadow-sm overflow-hidden">
              {!stats?.recentTrips?.length ? (
                <div className="py-20 flex flex-col items-center justify-center opacity-30">
                  <Clock size={48} className="mb-4" />
                  <p className="text-[10px] font-black uppercase tracking-widest">No trip history found</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-50">
                  {stats.recentTrips.map((trip) => (
                    <div key={trip._id} className="p-6 flex items-center justify-between hover:bg-white transition-all group">
                      <div className="flex items-center gap-5">
                        <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-amber-100 group-hover:text-amber-600 transition-all">
                          <MapPin size={20} />
                        </div>
                        <div>
                          <p className="font-black text-slate-800 text-sm truncate max-w-[150px] md:max-w-xs">{trip.drop?.address?.split(',')[0]}</p>
                          <p className="text-[9px] text-slate-400 font-bold uppercase mt-0.5">
                            {new Date(trip.createdAt).toLocaleDateString()} • {trip.status}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-black text-slate-900">₹{trip.fare}</p>
                        <ArrowUpRight size={14} className="text-slate-300 ml-auto mt-1" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Quick Shortcuts */}
          <div className="space-y-6">
            <h2 className="text-[11px] font-black uppercase tracking-[0.3em] text-slate-400 px-2">Quick Actions</h2>
            <div className="bg-white rounded-[2.5rem] p-4 border border-white shadow-sm space-y-2">
              <ShortcutItem icon={ShieldCheck} label="Safety Center" sub="Emergency & SOS" onClick={() => navigate('/setting5/safty')} />
              <ShortcutItem icon={Gift} label="Offers" sub="Promo codes & discounts" onClick={() => navigate('/offers')} />
              <ShortcutItem icon={Info} label="Support" sub="Help & Help Center" onClick={() => navigate('/helpcenters')} />

            </div>
            <ExternalLinksCard />
          </div>

        </div>
      </div>
    </div>
  );
};

// --- MINI STAT COMPONENT ---
const MiniStat = ({ icon: Icon, label, value, color }) => {
  const colors = {
    amber: 'bg-amber-100 text-amber-600',
    blue: 'bg-blue-100 text-blue-600',
    emerald: 'bg-emerald-100 text-emerald-600',
  };
  return (
    <div className="bg-white p-5 rounded-[2.2rem] border border-white shadow-sm hover:shadow-md transition-all">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${colors[color]}`}>
        <Icon size={20} />
      </div>
      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
      <p className="text-xl font-black text-slate-900 tracking-tighter">{value}</p>
    </div>
  );
};

// --- SHORTCUT ITEM ---
const ShortcutItem = ({ icon: Icon, label, sub, onClick }) => (
  <button onClick={onClick} className="w-full flex items-center gap-4 p-4 rounded-3xl hover:bg-slate-50 transition-all text-left group">
    <div className="p-3 bg-slate-100 rounded-2xl text-slate-500 group-hover:bg-slate-900 group-hover:text-white transition-all">
      <Icon size={18} />
    </div>
    <div>
      <p className="text-xs font-black text-slate-900 uppercase tracking-tight">{label}</p>
      <p className="text-[10px] text-slate-400 font-medium">{sub}</p>
    </div>
    <ChevronRight size={14} className="ml-auto text-slate-300" />
  </button>
);

export default Dashboard;