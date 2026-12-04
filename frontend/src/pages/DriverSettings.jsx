import React, { useState, useMemo, useContext } from "react";
import { AppContext } from "../context/AppContext";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ArrowLeft, User, Car, FileText, Wallet, Landmark, 
  Bell, Shield, Lock, MessageSquareWarning, 
  HelpCircle, ChevronRight, LogOut, Search, X, Zap,
  RotateCcw, ShieldCheck, Mic 
} from "lucide-react";
import toast from 'react-hot-toast';

// Move static data outside the component to prevent re-creation on every render
const SETTINGS_GROUPS = [
  {
    title: "Personal & Vehicle",
    items: [
      { label: "Account & Profile", icon: <User size={20}/>, path: "/driver/profiles", desc: "Manage your personal details" },
      { label: "Vehicle Details", icon: <Car size={20}/>, path: "/driver/vehicle", desc: "Car info and documentation" },
      { label: "Documents", icon: <FileText size={20}/>, path: "/driver/documents", desc: "License and permits" },
    ]
  },
  {
    title: "Finance",
    items: [
      { label: "Wallet & Earnings", icon: <Wallet size={20}/>, path: "/driver/wallet", desc: "Balance and transaction history" },
      { label: "Bank & Payout", icon: <Landmark size={20}/>, path: "/payout-settings", desc: "Manage bank accounts" },
    ]
  },
  {
    title: "System & Safety",
    items: [
      { label: "Voice Assistant", icon: <Mic size={20}/>, path: "/driver/voice", isNew: true, desc: "Wake-up & close voice commands" },
      { label: "Notifications", icon: <Bell size={20}/>, path: "/driver/notifications", desc: "Alerts and message settings" },
      { label: "Safety & Emergency", icon: <Shield size={20}/>, path: "/driver/safety", desc: "SOS and emergency contacts" },
      { label: "Security", icon: <Lock size={20}/>, path: "/driver/security", desc: "Password and privacy" },
    ]
  },
  {
    title: "Support",
    items: [
      { label: "Complaints & Issues", icon: <MessageSquareWarning size={20}/>, path: "/driver/complaints", isNew: true, desc: "Report a problem" },
      { label: "Help & Support", icon: <HelpCircle size={20}/>, path: "/driver/support", isNew: true, desc: "FAQs and live chat" },
      { label: "Terms & Conditions", icon: <FileText size={20}/>, path: "/terms", desc: "Legal agreements" },
    ]
  },
  {
    title: "Payment Legal",
    items: [
      { label: "Contact Us", icon: <HelpCircle size={20}/>, path: "/contact-us", desc: "Customer care support" },
      { label: "Refund Policy", icon: <RotateCcw size={20}/>, path: "/refund-policy", desc: "View refund status" },
      { label: "Payment Privacy", icon: <ShieldCheck size={20}/>, path: "/privacy-policy", desc: "Privacy policy details" },
      { label: "Payment Terms", icon: <FileText size={20}/>, path: "/terms-and-conditions", desc: "Payment condition terms" },
    ]
  }
];

const DriverSettings = () => {
  const { logout } = useContext(AppContext);
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  const handleLogout = () => {
    if (logout) logout("driver");
    toast.success("Logged out successfully");
    navigate('/driverR'); 
  };

  // Search Filtering Logic
  const filteredSettings = useMemo(() => {
    if (!searchQuery) return SETTINGS_GROUPS;
    const query = searchQuery.toLowerCase();
    
    return SETTINGS_GROUPS.map(group => ({
      ...group,
      items: group.items.filter(item => 
        item.label.toLowerCase().includes(query) ||
        (item.desc && item.desc.toLowerCase().includes(query))
      )
    })).filter(group => group.items.length > 0);
  }, [searchQuery]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-10">
      
      {/* --- PREMIUM HEADER --- */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-slate-100 px-6 py-4">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
                <button 
                  onClick={() => navigate(-1)} 
                  className="p-2.5 bg-slate-100 hover:bg-slate-200 rounded-2xl transition-colors active:scale-95"
                >
                  <ArrowLeft size={20} className="text-slate-600" />
                </button>
                <h1 className="text-xl font-bold tracking-tight text-slate-800">Settings</h1>
            </div>
            <div className="w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center text-white font-bold shadow-lg shadow-indigo-200">
                S
            </div>
        </div>

        {/* --- SEARCH BAR --- */}
        <div className="max-w-xl mx-auto mt-4 relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
            <input 
                type="text"
                placeholder="Search settings (e.g. Wallet, Documents)"
                className="w-full bg-slate-100 border-none rounded-[1.2rem] py-3.5 pl-12 pr-10 outline-none focus:ring-2 ring-indigo-500/20 transition-all text-sm font-medium"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
                <button 
                    onClick={() => setSearchQuery("")}
                    className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-200 rounded-full"
                >
                    <X size={14} className="text-slate-500" />
                </button>
            )}
        </div>
      </header>

      <div className="max-w-xl mx-auto p-4 space-y-8 mt-2">
        
        <AnimatePresence mode="wait">
            {filteredSettings.length > 0 ? (
                <motion.div 
                    key="results"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-8"
                >
                    {/* --- MINI PROFILE PROMO --- (Only shows when not searching) */}
                    {!searchQuery && (
                        <div className="bg-gradient-to-br from-indigo-600 to-violet-700 p-6 rounded-[2.5rem] text-white shadow-xl shadow-indigo-100 flex items-center justify-between">
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80">Account Status</p>
                                <h2 className="text-xl font-bold mt-1">Verified Captain</h2>
                                <div className="flex items-center gap-2 mt-2 bg-white/10 w-fit px-3 py-1 rounded-full backdrop-blur-md">
                                    <Zap size={14} className="text-yellow-400 fill-yellow-400" />
                                    <span className="text-[10px] font-bold">Priority Dispatch Active</span>
                                </div>
                            </div>
                            <div className="h-16 w-16 bg-white/20 rounded-2xl flex items-center justify-center border border-white/30 backdrop-blur-sm">
                                <User size={32} />
                            </div>
                        </div>
                    )}

                    {/* --- SETTINGS GROUPS --- */}
                    {filteredSettings.map((group, gIdx) => (
                      <div key={gIdx} className="space-y-3">
                          <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest px-2">
                            {group.title}
                          </h3>
                          
                          <div className="bg-white border border-slate-100 rounded-[2rem] overflow-hidden shadow-sm">
                            {group.items.map((item, iIdx) => (
                                <motion.div
                                  key={iIdx}
                                  whileTap={{ backgroundColor: "#F8FAFC" }}
                                  onClick={() => navigate(item.path)}
                                  className={`flex items-center justify-between p-5 cursor-pointer transition-colors ${
                                      iIdx !== group.items.length - 1 ? "border-b border-slate-50" : ""
                                  }`}
                                >
                                  <div className="flex items-center gap-4">
                                      <div className="text-indigo-600 bg-indigo-50 p-2.5 rounded-2xl">
                                          {item.icon}
                                      </div>
                                      <div className="flex flex-col">
                                          <div className="flex items-center gap-2">
                                              <span className="text-sm font-bold text-slate-700">
                                                  {item.label}
                                              </span>
                                              {item.isNew && (
                                                  <span className="bg-emerald-500 text-[8px] font-black text-white px-2 py-0.5 rounded-lg uppercase tracking-tighter">
                                                      New
                                                  </span>
                                              )}
                                          </div>
                                          <p className="text-xs text-slate-400 font-medium">{item.desc}</p>
                                      </div>
                                  </div>
                                  <ChevronRight size={18} className="text-slate-300" />
                                </motion.div>
                            ))}
                          </div>
                      </div>
                    ))}
                </motion.div>
            ) : (
                /* --- EMPTY SEARCH STATE --- */
                <motion.div 
                    initial={{ opacity: 0 }} 
                    animate={{ opacity: 1 }} 
                    className="text-center py-20"
                >
                    <div className="bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Search size={24} className="text-slate-400" />
                    </div>
                    <h3 className="text-slate-800 font-bold">No results found</h3>
                    <p className="text-slate-500 text-sm">We couldn't find any settings matching "{searchQuery}"</p>
                </motion.div>
            )}
        </AnimatePresence>

        {/* --- LOGOUT SECTION --- */}
        {!searchQuery && (
            <div className="space-y-6">
                <button 
                  onClick={handleLogout}
                  className="w-full bg-white border border-red-100 text-red-500 p-5 rounded-[2rem] flex items-center justify-center gap-3 font-bold text-sm shadow-sm hover:bg-red-50 transition-colors active:scale-95"
                >
                  <LogOut size={18} /> Logout Account
                </button>

                {/* --- FOOTER --- */}
                <div className="text-center pb-6">
                    <p className="text-[10px] text-slate-300 font-bold uppercase tracking-[0.4em]">Version 2.4.0 (Stable Build)</p>
                </div>
            </div>
        )}

      </div>
    </div>
  );
};

export default DriverSettings;