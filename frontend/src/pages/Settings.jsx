import React, { useContext, useState } from 'react';
import { AppContext } from '../context/AppContext';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  User, MapPin, Heart, CreditCard, History, 
  ShieldCheck, Bell, Lock, HelpCircle, Laptop, 
  ChevronRight, LogOut, Smartphone, Globe, RotateCcw, 
  FileText, Info, Trash2, Search, X, 
  Wallet, AlertCircle, MessageSquare, Headphones, Mic
} from 'lucide-react';

const Settings = () => {
  const { user, logout } = useContext(AppContext);
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const handleLogout = () => {
    logout('user');
    navigate('/login');
  };

  // COMPLETE DATA STRUCTURE (Restored and enhanced)
  const settingsData = [
    {
      group: "Account & Finance",
      items: [
        { icon: User, label: "Profile Information", sub: "profile, account, user profile", path: "/profile" },
        { icon: MapPin, label: "Saved Locations", sub: "location, home, office", path: "/setting5/location" },
        { icon: History, label: "Ride History", sub: "my ride, history", path: "/myridehist" },
        { icon: Wallet, label: "My Wallet", sub: "Add Money wallet", path: "/wallet" },
        { icon: RotateCcw, label: "Refund Request", sub: "Payment Refund Request", path: "/rewallet" },
        { icon: History, label: "Payment Refund", sub: "Payment Refund History", path: "/statusrewallet" },
      ]
    },
    {
      group: "Ride Experience",
      items: [
        { icon: Mic, label: "Voice Assistant", sub: "voice, wake up, hello do it, mic", path: "/setting5/voice" },
        { icon: Heart, label: "Ride Preferences", sub: "preference, ac, vehicle type", path: "/setting5/Preferences" },
        { icon: Bell, label: "Notifications", sub: "alerts, sms, push", path: "/setting5/notification" },
      ]
    },
    {
      group: "Privacy & Safety",
      items: [
        { icon: ShieldCheck, label: "Safety Center", sub: "sos, safety, trusted contacts", path: "/setting5/safty" },
        { icon: Lock, label: "Privacy", sub: "privacy settings", path: "/privicy" },
      ]
    },
    {
      group: "Support & Help",
      items: [
        { icon: HelpCircle, label: "Help & Support", sub: "help, support", path: "/help" },
        { icon: Headphones, label: "Help Center", sub: "faq, help centers", path: "/helpcenters" },
        { icon: Info, label: "Ride Issues", sub: "complaint, ride issue", path: "/complaint" },
        { icon: CreditCard, label: "Payment Issues", sub: "report, payment issue", path: "/Report" },
        { icon: RotateCcw, label: "Lost Item", sub: "lost, support", path: "/support/lost-item" },
        { icon: MessageSquare, label: "Live Chat", sub: "chat, live support", path: "/support/chat" },
        { icon: History, label: "Support History", sub: "issue resolve", path: "/support" },
      ]
    },
    {
      group: "App & Legal",
      items: [
        { icon: Info, label: "App Details", sub: "about app, details", path: "/details" },
        { icon: FileText, label: "Terms & Conditions", sub: "terms, conditions", path: "/terms" },
        { icon: Trash2, label: "Delete Account", sub: "remove account", path: "/delete", danger: true },
      ]
    },
    {
      group: "Payment Legal",
      items: [
        { icon: Headphones, label: "Contact Us", sub: "customer care", path: "/contact-us" },
        { icon: RotateCcw, label: "Refund Policy", sub: "refund", path: "/refund-policy" },
        { icon: ShieldCheck, label: "Payment Privacy", sub: "privacy policy", path: "/privacy-policy" },
        { icon: FileText, label: "Payment Terms", sub: "payment condition", path: "/terms-and-conditions" },
      ]
    }
  ];

  const filteredSettings = settingsData.map(group => ({
    ...group,
    items: group.items.filter(item => 
      item.label.toLowerCase().includes(searchQuery.toLowerCase()) || 
      item.sub.toLowerCase().includes(searchQuery.toLowerCase())
    )
  })).filter(group => group.items.length > 0);

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-900 pb-32 font-sans selection:bg-amber-100">
      
      {/* --- CUSTOM LOGOUT MODAL --- */}
      <AnimatePresence>
        {showLogoutModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowLogoutModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 40 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 40 }}
              className="relative bg-white w-full max-w-sm rounded-[3rem] p-8 shadow-2xl text-center overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-2 bg-red-500" />
              <div className="w-20 h-20 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertCircle size={40} strokeWidth={2.5} />
              </div>
              <h3 className="text-2xl font-black text-slate-800 mb-2 uppercase tracking-tight">Logout?</h3>
              <p className="text-slate-500 font-medium text-sm mb-8 px-4">You will need to login again to book your next ride.</p>
              
              <div className="space-y-3">
                <button 
                  onClick={handleLogout}
                  className="w-full py-4 bg-red-500 text-white rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-red-600 transition-all active:scale-95 shadow-lg shadow-red-200"
                >
                  Yes, Log Me Out
                </button>
                <button 
                  onClick={() => setShowLogoutModal(false)}
                  className="w-full py-4 bg-slate-100 text-slate-500 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-slate-200 transition-all active:scale-95"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="max-w-xl mx-auto p-6 space-y-8">
        
        {/* --- HEADER --- */}
        <header className="pt-8 flex justify-between items-end">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <h1 className="text-4xl font-black italic tracking-tighter uppercase text-slate-900 leading-none">Settings</h1>
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.3em] mt-2 flex items-center gap-2">
               <span className="w-8 h-[2px] bg-amber-400"></span>
               Control Center
            </p>
          </motion.div>
        </header>

        {/* --- SEARCH BOX --- */}
        <div className="relative group">
          <div className="absolute inset-y-0 left-5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-amber-500 transition-colors">
            <Search size={20} />
          </div>
          <input 
            type="text"
            placeholder="Search settings..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border-none py-5 pl-14 pr-12 rounded-[2rem] shadow-[0_15px_40px_rgba(0,0,0,0.03)] focus:ring-2 focus:ring-amber-500/20 outline-none transition-all font-bold text-slate-700"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery("")}
              className="absolute inset-y-0 right-6 flex items-center text-slate-300 hover:text-red-500"
            >
              <X size={20} />
            </button>
          )}
        </div>

        {/* --- USER QUICK PROFILE --- */}
        {!searchQuery && (
          <motion.div 
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate('/profile')}
            className="bg-slate-900 p-6 rounded-[2.5rem] shadow-2xl flex items-center justify-between cursor-pointer relative overflow-hidden group"
          >
            <div className="absolute right-0 top-0 w-32 h-32 bg-amber-400/10 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-amber-400/20 transition-all" />
            <div className="flex items-center gap-5 relative z-10">
              <div className="w-16 h-16 bg-amber-400 rounded-2xl flex items-center justify-center text-slate-900 shadow-lg shadow-amber-400/20">
                 <User size={30} strokeWidth={2.5} />
              </div>
              <div>
                 <h3 className="font-black text-white text-lg uppercase tracking-tight">{user?.fullName || "Guest User"}</h3>
                 <p className="text-xs text-slate-400 font-bold tracking-widest">+{user?.phone || "0000000000"}</p>
              </div>
            </div>
            <div className="bg-white/10 p-3 rounded-xl text-amber-400 group-hover:bg-amber-400 group-hover:text-slate-900 transition-all">
              <ChevronRight size={20} strokeWidth={3} />
            </div>
          </motion.div>
        )}

        {/* --- DYNAMIC SETTINGS GROUPS --- */}
        <div className="space-y-10">
          <AnimatePresence mode='popLayout'>
            {filteredSettings.length > 0 ? (
              filteredSettings.map((group, idx) => (
                <motion.section 
                  key={group.group}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="space-y-4"
                >
                  <h2 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.25em] ml-6">{group.group}</h2>
                  <div className="bg-white rounded-[2.8rem] shadow-[0_10px_50px_rgba(0,0,0,0.02)] border border-slate-100/50 overflow-hidden">
                    {group.items.map((item, i) => (
                      <SettingRow 
                        key={i}
                        icon={item.icon} 
                        label={item.label} 
                        sub={item.sub} 
                        danger={item.danger}
                        onClick={() => navigate(item.path)} 
                      />
                    ))}
                  </div>
                </motion.section>
              ))
            ) : (
              <div className="text-center py-20 bg-white rounded-[3rem] border-2 border-dashed border-slate-100">
                <Search size={48} className="mx-auto text-slate-200 mb-4" />
                <p className="text-slate-400 font-black uppercase text-xs tracking-widest">No matching settings</p>
              </div>
            )}
          </AnimatePresence>

          {/* --- LOGOUT BUTTON --- */}
          {!searchQuery && (
            <motion.button 
              whileTap={{ scale: 0.96 }}
              onClick={() => setShowLogoutModal(true)}
              className="w-full flex items-center justify-center gap-3 p-7 bg-red-50 text-red-500 rounded-[2.2rem] font-black uppercase text-xs tracking-[0.2em] hover:bg-red-500 hover:text-white transition-all duration-300 border border-red-100/50 group"
            >
              <LogOut size={20} className="group-hover:rotate-12 transition-transform" />
              Sign Out Account
            </motion.button>
          )}

          <div className="text-center pt-4 opacity-40">
             <p className="text-[9px] text-slate-900 font-black uppercase tracking-[0.5em]">Rapido Premium v2.4.0</p>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- REUSABLE ROW COMPONENT ---
const SettingRow = ({ icon: Icon, label, sub, onClick, danger }) => (
  <button 
    onClick={onClick}
    className="w-full flex items-center justify-between p-6 hover:bg-slate-50 transition-all text-left group border-b border-slate-50 last:border-0"
  >
    <div className="flex items-center gap-5">
      <div className={`p-3 rounded-2xl transition-all duration-300 ${
        danger 
          ? 'bg-red-50 text-red-500 group-hover:bg-red-500 group-hover:text-white' 
          : 'bg-slate-50 text-slate-400 group-hover:bg-amber-100 group-hover:text-amber-600'
      }`}>
        <Icon size={22} strokeWidth={2.5} />
      </div>
      <div>
        <p className={`text-[15px] font-bold tracking-tight ${danger ? 'text-red-500' : 'text-slate-700'}`}>
            {label}
        </p>
        {sub && <p className="text-[10px] text-slate-400 font-semibold mt-0.5 uppercase tracking-wide opacity-70 truncate max-w-[180px]">{sub}</p>}
      </div>
    </div>
    <div className="p-2 rounded-full bg-transparent group-hover:bg-white group-hover:shadow-md transition-all">
       <ChevronRight size={18} className="text-slate-300 group-hover:text-slate-600 transition-colors" />
    </div>
  </button>
);

export default Settings;