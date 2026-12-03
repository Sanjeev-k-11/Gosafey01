import React, { useContext, useState, useEffect } from 'react';
import { AppContext } from '../context/AppContext';
import { motion } from 'framer-motion';
import { 
  Server, ArrowLeft, RefreshCcw, MessageSquare, 
  Map as MapIcon, AlertTriangle, ShieldCheck, 
  Activity, Clock, ExternalLink, Search, Navigation
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';

const SystemHealth = () => {
  const { authAxios } = useContext(AppContext);
  const navigate = useNavigate();
  
  const [infraData, setInfraData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSynced, setLastSynced] = useState('');

  const fetchInfraData = async (isBackground = false) => {
    if (isBackground) setIsRefreshing(true);
    else setLoading(true);

    try {
      const response = await authAxios.get('/admin/infra-health');
      if (response.data.success) {
        setInfraData(response.data.data);
        const now = new Date();
        setLastSynced(now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));

        if (response.data.data.sms.isLow && !isBackground) {
          toast.warning("Fast2SMS Balance is low!");
        }
      }
    } catch (error) {
      toast.error("Failed to connect to monitoring service");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchInfraData();
    const interval = setInterval(() => fetchInfraData(true), 300000); 
    return () => clearInterval(interval);
  }, []);

  const MapboxUsageBar = ({ title, icon: Icon, usage, limit, color }) => {
    const percent = Math.min((usage / limit) * 100, 100).toFixed(1);
    const isHigh = parseFloat(percent) > 90;

    return (
      <div className="mb-6 last:mb-0">
        <div className="flex items-center gap-3 mb-2">
           <Icon size={16} className="text-slate-400" />
           <span className="text-xs font-black text-slate-700 uppercase tracking-widest">{title}</span>
        </div>
        <div className="flex justify-between items-baseline mb-2">
            <h4 className="text-xl font-black text-slate-900">{usage.toLocaleString()} <span className="text-xs font-bold text-slate-400">requests</span></h4>
            <span className="text-[10px] font-black uppercase text-slate-400">{limit / 1000}k Free Limit</span>
        </div>
        <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
          <motion.div 
            initial={{ width: 0 }} 
            animate={{ width: `${percent}%` }}
            transition={{ duration: 1 }}
            className={`h-full rounded-full ${isHigh ? 'bg-rose-500' : color}`}
          />
        </div>
      </div>
    );
  };

  if (loading && !infraData) {
    return (
      <div className="min-h-screen bg-[#FBFBFB] flex flex-col items-center justify-center">
        <Server className="animate-bounce text-slate-900 mb-4" size={48} />
        <p className="text-slate-400 font-black text-[10px] tracking-[0.3em] uppercase">Syncing Infrastructure...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBFBFB] text-slate-900 pb-20">
      <header className="h-24 border-b border-slate-100 bg-white/80 backdrop-blur-xl sticky top-0 z-20 px-6 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <button onClick={() => navigate(-1)} className="w-10 h-10 bg-slate-50 hover:bg-slate-900 hover:text-white rounded-xl flex items-center justify-center transition-all">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-xl font-black uppercase tracking-tight">System Health</h1>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
               <Activity size={12} className="text-emerald-500" /> API Status Monitor
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 px-4 py-2 bg-slate-50 rounded-xl border border-slate-100">
            <Clock size={14} className="text-slate-400" />
            <span className="text-[10px] font-black text-slate-500 uppercase">Last Sync: {lastSynced}</span>
          </div>
          <button onClick={() => fetchInfraData(true)} disabled={isRefreshing} className="px-5 py-3 bg-slate-900 text-white rounded-xl flex items-center gap-2 hover:opacity-90 transition-all disabled:opacity-50">
            <RefreshCcw size={16} className={isRefreshing ? "animate-spin" : ""} />
            <span className="text-xs font-black uppercase hidden sm:block">Sync Now</span>
          </button>
        </div>
      </header>

      <main className="max-w-[1200px] mx-auto p-6 lg:p-10 space-y-10">
        <div className={`p-6 rounded-[2rem] border flex items-center gap-5 ${infraData?.sms?.isLow ? 'bg-rose-50 border-rose-200' : 'bg-emerald-50 border-emerald-100'}`}>
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white ${infraData?.sms?.isLow ? 'bg-rose-500' : 'bg-emerald-500'}`}>
            {infraData?.sms?.isLow ? <AlertTriangle size={28} /> : <ShieldCheck size={28} />}
          </div>
          <div>
            <h2 className="text-xl font-black uppercase">{infraData?.sms?.isLow ? 'Action Required' : 'All Systems Operational'}</h2>
            <p className="text-xs font-bold text-slate-500">
              {infraData?.sms?.isLow ? 'Fast2SMS Wallet is critically low. Immediate recharge needed.' : 'Infrastructure APIs are communicating correctly with the server.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* SMS CARD */}
          <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm relative overflow-hidden">
            <div className="flex justify-between items-start mb-8">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center"><MessageSquare size={24} /></div>
                <div>
                  <h3 className="text-sm font-black uppercase">Fast2SMS Gateway</h3>
                  <p className="text-[10px] font-bold text-slate-400">Live Wallet Balance</p>
                </div>
              </div>
              <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase ${infraData?.sms?.success ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                {infraData?.sms?.success ? 'Connected' : 'Offline'}
              </span>
            </div>
            <div className="mb-8">
              <h2 className={`text-6xl font-black tracking-tighter ${infraData?.sms?.isLow ? 'text-rose-500' : 'text-slate-900'}`}>
                ₹{infraData?.sms?.balance}
              </h2>
            </div>
            <a href="https://www.fast2sms.com/" target="_blank" rel="noreferrer" className="w-full flex items-center justify-center gap-2 py-4 bg-slate-50 hover:bg-slate-900 hover:text-white rounded-2xl text-xs font-black uppercase transition-all">
              Top Up Wallet <ExternalLink size={16} />
            </a>
          </div>

          {/* MAPBOX CARD */}
          <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm relative overflow-hidden">
             <div className="flex justify-between items-start mb-8">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center"><MapIcon size={24} /></div>
                <div>
                  <h3 className="text-sm font-black uppercase">Mapbox Metrics</h3>
                  <p className="text-[10px] font-bold text-slate-400">API Usage Monitor</p>
                </div>
              </div>
              <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase ${infraData?.mapbox?.success ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                {infraData?.mapbox?.success ? 'Connected' : 'Offline'}
              </span>
            </div>

            <div className="space-y-6">
               <MapboxUsageBar title="Map Loads" icon={MapIcon} usage={infraData?.mapbox?.maps?.usage} limit={50000} color="bg-orange-500" />
               <MapboxUsageBar title="Geocoding" icon={Search} usage={infraData?.mapbox?.search?.usage} limit={100000} color="bg-blue-500" />
               <MapboxUsageBar title="Navigation" icon={Navigation} usage={infraData?.mapbox?.navigation?.usage} limit={100000} color="bg-indigo-500" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default SystemHealth;