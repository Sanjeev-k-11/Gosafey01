import React, { useState, useEffect, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ArrowLeft, Landmark, Car, Hash, Palette, ShieldCheck, 
  CheckCircle2, Clock, ExternalLink, Loader2, Ban, 
  ShieldAlert, Star, Zap, Smartphone, Mail, MapPin, Eye, 
  Lock, Unlock, ShieldQuestion, ChevronDown, X, Maximize2
} from "lucide-react";
import { AppContext } from "../context/AppContext";
import { toast } from "react-hot-toast";

const DriverFullProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { authAxios } = useContext(AppContext);
  
  const [driver, setDriver] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  
  // NEW: State for the Glass Document Viewer
  const [viewingDoc, setViewingDoc] = useState(null);

  const fetchDriverDetails = async () => {
    try {
      const { data } = await authAxios.get(`/driver/drivers`);
      if (data.success) {
        const found = data.drivers.find(d => d._id === id);
        setDriver(found);
      }
    } catch (error) {
      toast.error("Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDriverDetails(); }, [id]);

  const toggleBlock = async () => {
    setActionLoading(true);
    try {
        const { data } = await authAxios.patch(`/driver/toggle-block/${id}`);
        if(data.success) {
            toast.success(data.message);
            setDriver({...driver, isBlocked: data.isBlocked});
        }
    } catch (e) { toast.error("Action failed"); }
    finally { setActionLoading(false); }
  };

  if (loading) return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center">
      <Loader2 className="animate-spin text-indigo-500 mb-4" size={40} />
      <p className="text-gray-500 font-black uppercase tracking-widest text-[10px]">Accessing Secure Vault...</p>
    </div>
  );

  if (!driver) return <div className="text-white text-center py-20 font-black uppercase tracking-widest">Driver Not Found</div>;

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans p-4 md:p-10 relative overflow-x-hidden">
      
      {/* --- PREMIUM BACKGROUND GLOWS --- */}
      <div className="fixed top-0 left-0 w-full h-full -z-10">
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-indigo-600/10 blur-[140px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-emerald-600/5 blur-[120px] rounded-full" />
      </div>

      {/* --- GLASS DOCUMENT VIEWER MODAL --- */}
      <AnimatePresence>
        {viewingDoc && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-10 bg-black/60 backdrop-blur-2xl"
            onClick={() => setViewingDoc(null)}
          >
            <motion.button 
              whileHover={{ scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              className="absolute top-6 right-6 p-4 bg-white/10 border border-white/20 rounded-full text-white z-[110] backdrop-blur-xl"
            >
              <X size={24} />
            </motion.button>

            <motion.div 
              initial={{ scale: 0.9, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 20, opacity: 0 }}
              className="relative max-w-5xl w-full h-full flex items-center justify-center bg-white/5 border border-white/10 rounded-[3rem] overflow-hidden shadow-[0_0_100px_rgba(0,0,0,0.5)]"
              onClick={(e) => e.stopPropagation()}
            >
               <img 
                 src={viewingDoc.url} 
                 className="w-full h-full object-contain p-4 md:p-12" 
                 alt="Document Preview" 
               />
               <div className="absolute bottom-8 left-1/2 -translate-x-1/2 px-6 py-3 bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl flex items-center gap-4">
                  <p className="text-xs font-black uppercase italic tracking-widest text-indigo-400">{viewingDoc.title}</p>
                  <div className="w-[1px] h-4 bg-white/20" />
                  <button onClick={() => window.open(viewingDoc.url, '_blank')} className="text-white hover:text-indigo-400 transition-colors">
                    <ExternalLink size={16} />
                  </button>
               </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* --- HEADER --- */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center justify-between gap-6">
            <button onClick={() => navigate(-1)} className="group flex items-center gap-3 px-6 py-4 bg-white/5 border border-white/10 rounded-[1.5rem] hover:bg-white/10 transition-all backdrop-blur-md">
                <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform text-indigo-400" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em] italic text-gray-400">Operations Control</span>
            </button>

            <button onClick={toggleBlock} disabled={actionLoading} className={`flex items-center gap-3 px-8 py-4 rounded-[1.5rem] border font-black text-[10px] uppercase tracking-widest transition-all shadow-2xl ${driver.isBlocked ? 'bg-emerald-500 border-emerald-400 text-black' : 'bg-red-500/10 border-red-500/20 text-red-500 hover:bg-red-500/20'}`}>
                {actionLoading ? <Loader2 className="animate-spin" size={16}/> : driver.isBlocked ? <ShieldCheck size={16}/> : <Ban size={16}/>}
                {driver.isBlocked ? 'Authorize Driver' : 'Revoke Access'}
            </button>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* --- LEFT PROFILE CARD --- */}
            <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="lg:col-span-4">
                <div className="bg-white/5 border border-white/10 backdrop-blur-3xl rounded-[3rem] p-10 flex flex-col items-center text-center shadow-2xl relative">
                    <div className="w-48 h-48 rounded-[3.5rem] p-1.5 border-2 border-dashed border-white/10 relative mb-8">
                        <div className="w-full h-full rounded-[3rem] overflow-hidden border-4 border-[#050505] shadow-2xl relative">
                            <img src={driver.profilePhoto?.url} alt="Profile" className="w-full h-full object-cover" />
                        </div>
                        <div className={`absolute -bottom-2 -right-2 w-10 h-10 rounded-2xl border-4 border-[#050505] shadow-lg flex items-center justify-center ${driver.isOnline ? 'bg-emerald-500 shadow-emerald-500/40 animate-pulse' : 'bg-gray-700'}`}>
                             <Zap size={16} className="text-white" fill={driver.isOnline ? "currentColor" : "none"} />
                        </div>
                    </div>
                    
                    <h2 className="text-3xl font-black uppercase italic tracking-tighter leading-none">{driver.fullName}</h2>
                    <p className="text-indigo-500 font-black text-[10px] uppercase tracking-[0.4em] mt-3">{driver.vehicle?.type} CAPTAIN</p>
                    
                    <div className="w-full mt-10 space-y-6 pt-10 border-t border-white/5">
                        <ProfileRow icon={<Smartphone size={16}/>} label="Contact Number" value={driver.phone} />
                        <ProfileRow icon={<Mail size={16}/>} label="Secure Email" value={driver.email || "---"} />
                        <ProfileRow icon={<MapPin size={16}/>} label="Operational City" value={driver.currentAddress || "---"} />
                    </div>
                </div>
            </motion.div>

            {/* --- RIGHT CONTENT --- */}
            <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }} className="lg:col-span-8 space-y-8">
                
                {/* FINANCIAL VAULT */}
                <div className="bg-white/5 border border-white/10 backdrop-blur-3xl rounded-[3rem] p-10 relative overflow-hidden shadow-2xl">
                    <header className="flex items-center justify-between mb-10">
                        <h3 className="text-[11px] font-black text-gray-500 uppercase tracking-[0.4em] flex items-center gap-3 italic">
                            <Landmark size={20} className="text-indigo-500" /> Settlement Vault
                        </h3>
                        {!driver.razorpayAccountId && (
                            <div className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-xl text-[9px] font-black uppercase italic">
                                <Clock size={12} className="animate-pulse" /> Pending Razorpay Link
                            </div>
                        )}
                    </header>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                        <div className="p-8 bg-black/40 rounded-[2rem] border border-white/5 shadow-inner">
                            <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest">Driver Earnings</p>
                            <p className="text-4xl font-black text-emerald-500 mt-2 italic tracking-tighter">₹{driver.walletBalance?.toLocaleString()}</p>
                        </div>
                        <div className="bg-white/5 rounded-[2.5rem] border border-white/10 p-8 space-y-4">
                             <BankField label="Banking Institution" value={driver.payoutSettings?.bankName} />
                             <BankField label="A/C Identifier" value={driver.payoutSettings?.accountNumber} isSensitive />
                             <BankField label="Network IFSC" value={driver.payoutSettings?.ifscCode} highlight />
                        </div>
                    </div>
                </div>

                {/* --- DOCUMENT VAULT --- */}
                <div className="bg-white/5 border border-white/10 backdrop-blur-3xl rounded-[3rem] p-10 shadow-2xl">
                    <header className="flex items-center justify-between mb-10">
                        <div>
                            <h3 className="text-[11px] font-black text-gray-500 uppercase tracking-[0.4em] italic flex items-center gap-3">
                                <ShieldCheck size={20} className="text-indigo-500" /> Identity Records
                            </h3>
                            <p className="text-[8px] text-gray-600 font-bold uppercase mt-1 tracking-widest">Encrypted document verification system</p>
                        </div>
                        <div className="bg-indigo-500/10 border border-indigo-500/20 px-4 py-2 rounded-full flex items-center gap-2">
                             <Lock size={12} className="text-indigo-400" />
                             <span className="text-[8px] font-black text-indigo-400 uppercase tracking-tighter">Vault Secured</span>
                        </div>
                    </header>

                    <div className="space-y-4">
                        <DocumentStrip 
                            title="Driving License" 
                            url={driver.documents?.license?.url} 
                            status={driver.documents?.license?.status}
                            onView={() => setViewingDoc({ url: driver.documents?.license?.url, title: "Driving License" })}
                        />
                        <DocumentStrip 
                            title="RC Records (Vehicle)" 
                            url={driver.documents?.rcBook?.url} 
                            status={driver.documents?.rcBook?.status} 
                            onView={() => setViewingDoc({ url: driver.documents?.rcBook?.url, title: "Vehicle RC" })}
                        />
                        <DocumentStrip 
                            title="Aadhar Card (Identity)" 
                            url={driver.documents?.aadhar?.url} 
                            status={driver.documents?.aadhar?.status} 
                            onView={() => setViewingDoc({ url: driver.documents?.aadhar?.url, title: "Aadhar ID Card" })}
                        />
                    </div>
                </div>

            </motion.div>
        </div>

        {/* SECURITY FOOTER */}
        <div className="text-center pb-20 pt-10 border-t border-white/5 mt-10 opacity-30">
            <p className="text-[8px] text-gray-600 font-black uppercase tracking-[0.5em]">System Protocol v4.1.2 • PCI-DSS COMPLIANT ARCHITECTURE</p>
        </div>

      </div>
    </div>
  );
};

// --- COMPACT DOCUMENT STRIP COMPONENT ---
const DocumentStrip = ({ title, url, status, onView }) => {
    const [isRevealed, setIsRevealed] = useState(false);

    return (
        <motion.div layout className="overflow-hidden bg-[#0c0c0c]/50 border border-white/5 rounded-[2.2rem] transition-all hover:border-indigo-500/30">
            <div 
                onClick={() => url && setIsRevealed(!isRevealed)}
                className="p-6 flex items-center justify-between cursor-pointer group"
            >
                <div className="flex items-center gap-5">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border transition-all duration-500 
                        ${isRevealed ? 'bg-indigo-600 border-indigo-400 text-white shadow-[0_0_20px_rgba(79,70,229,0.4)]' : 'bg-white/5 border-white/10 text-gray-600 group-hover:text-indigo-400'}`}>
                        {isRevealed ? <Unlock size={20} /> : <Lock size={20} />}
                    </div>
                    <div>
                        <h4 className="text-sm font-black uppercase italic tracking-wider leading-none text-gray-200">{title}</h4>
                        <p className="text-[9px] font-bold text-gray-600 uppercase mt-1.5 tracking-widest flex items-center gap-2">
                           {url ? <><CheckCircle2 size={10} className="text-emerald-500"/> Digital Key Ready</> : 'No Records Linked'}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-6">
                    <div className={`text-[8px] font-black uppercase px-4 py-2 rounded-xl italic tracking-widest border transition-all
                        ${status === 'approved' 
                            ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.1)]' 
                            : 'bg-amber-500/10 text-amber-500 border-amber-500/20 shadow-[0_0_15px_rgba(245,158,11,0.05)]'}`}>
                        {status || 'PENDING'}
                    </div>
                    <ChevronDown size={18} className={`text-gray-700 transition-transform duration-700 ${isRevealed ? 'rotate-180 text-indigo-500' : ''}`} />
                </div>
            </div>

            <AnimatePresence>
                {isRevealed && (
                    <motion.div 
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="px-6 pb-6"
                    >
                        <div className="relative w-full aspect-video md:aspect-[21/9] rounded-[1.8rem] overflow-hidden bg-black border border-white/10 shadow-2xl group/img">
                            <img src={url} className="w-full h-full object-contain p-4" alt={title} />
                            
                            {/* Laser scanning laser line */}
                            <motion.div 
                                initial={{ top: "-100%" }}
                                animate={{ top: "100%" }}
                                transition={{ duration: 2.5, repeat: Infinity, ease: "linear" }}
                                className="absolute left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-indigo-400 to-transparent shadow-[0_0_25px_#818cf8] z-20 opacity-60"
                            />

                            {/* HOVER OVERLAY - NOW TRIGGERS INTERNAL VIEWER */}
                            <div className="absolute inset-0 bg-indigo-900/30 backdrop-blur-md opacity-0 group-hover/img:opacity-100 transition-all duration-500 flex items-center justify-center gap-4 z-30">
                                <button 
                                  onClick={(e) => { e.stopPropagation(); onView(); }}
                                  className="px-8 py-3 bg-white text-black rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center gap-2 shadow-2xl hover:scale-105 transition-transform"
                                >
                                    <Maximize2 size={16} /> Decrypt & Enlarge
                                </button>
                                <button 
                                  onClick={(e) => { e.stopPropagation(); setIsRevealed(false); }}
                                  className="p-3 bg-red-500/20 border border-red-500/40 text-red-500 rounded-2xl hover:bg-red-500 hover:text-white transition-all"
                                >
                                    <Lock size={16} />
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

// --- STYLISH HELPERS ---
const ProfileRow = ({ icon, label, value }) => (
    <div className="flex items-center gap-5 text-left group">
        <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center text-gray-600 border border-white/5 group-hover:border-indigo-500/30 transition-all">
            {icon}
        </div>
        <div>
            <p className="text-[8px] font-black text-gray-600 uppercase tracking-widest leading-none mb-1">{label}</p>
            <p className="text-xs font-black text-gray-300 truncate tracking-tight">{value || "---"}</p>
        </div>
    </div>
);

const BankField = ({ label, value, isSensitive, highlight }) => (
    <div className="flex justify-between items-center border-b border-white/5 py-3 group">
        <span className="text-[8px] font-black text-gray-600 uppercase tracking-widest">{label}</span>
        <span className={`text-[10px] font-black uppercase tracking-tighter italic ${highlight ? 'text-emerald-500' : 'text-white'} group-hover:-translate-x-1 transition-transform`}>
            {isSensitive && value ? `****${value.toString().slice(-4)}` : (value || "---")}
        </span>
    </div>
);

export default DriverFullProfile;