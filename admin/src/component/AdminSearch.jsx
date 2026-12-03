import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, ArrowRight, LayoutDashboard, Users, 
  ShieldCheck, Car, BadgePercent, Landmark, 
  Wallet, CreditCard, AlertCircle, MessageSquare, 
  History, Globe, Lock, Settings, Megaphone, X 
} from 'lucide-react';

const AdminSearch = () => {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const searchRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Sync paths with your App.js exactly
  const allRoutes = useMemo(() => [
    { label: "Dashboard", path: "/dashboard", icon: <LayoutDashboard size={18} />, group: "Core" },
    { label: "Financial Summary", path: "/summary", icon: <LayoutDashboard size={18} />, group: "Core" },
    { label: "Ride Dashboard", path: "/Dashboard/ride", icon: <LayoutDashboard size={18} />, group: "Core" },
    { label: "All Rides History", path: "/admin/ride", icon: <History size={18} />, group: "Core" },
    { label: "User Management", path: "/UserManag", icon: <Users size={18} />, group: "Management" },
    { label: "Verify Drivers", path: "/verifyDriver", icon: <ShieldCheck size={18} />, group: "Management" },
    { label: "All Drivers List", path: "/AllDriver", icon: <Car size={18} />, group: "Management" },
    { label: "Admin Incentives", path: "/AdminIncentive", icon: <BadgePercent size={18} />, group: "Management" },
    { label: "Driver Admit Card", path: "/Driver/Card", icon: <CreditCard size={18} />, group: "Management" },
    { label: "Manage Offers", path: "/manage-offers", icon: <BadgePercent size={18} />, group: "Management" },
    { label: "RezoPay Payouts", path: "/Rezopay/Verify", icon: <Landmark size={18} />, group: "Finance" },
    { label: "Bus Commission", path: "/Bus/Com", icon: <Wallet size={18} />, group: "Finance" },
    { label: "Payment Logs", path: "/AdminPayment", icon: <CreditCard size={18} />, group: "Finance" },
    { label: "Driver Payouts", path: "/DriverPayout", icon: <Wallet size={18} />, group: "Finance" },
    { label: "Salary Settlement", path: "/Salary", icon: <CreditCard size={18} />, group: "Finance" },
    { label: "Emergency SOS Monitor", path: "/Emergency", icon: <AlertCircle size={18} />, group: "Safety" },
    { label: "Pricing Settings", path: "/priceadd", icon: <BadgePercent size={18} />, group: "System" },
    { label: "User Support Chat", path: "/adminChat", icon: <MessageSquare size={18} />, group: "System" },
    { label: "Language Settings", path: "/Language", icon: <Globe size={18} />, group: "Settings" },
    { label: "App Privacy", path: "/App-Privicy", icon: <Lock size={18} />, group: "Settings" },
    { label: "Ads Banner Manager", path: "/Ads", icon: <Megaphone size={18} />, group: "Settings" },
  ], []);

  const filteredResults = query.length > 0 
    ? allRoutes.filter(route => 
        route.label.toLowerCase().includes(query.toLowerCase()) ||
        route.group.toLowerCase().includes(query.toLowerCase())
      )
    : [];

  const handleSelect = (path) => {
    navigate(path);
    setQuery("");
    setIsOpen(false);
  };

  return (
    <div className="w-full max-w-sm relative" ref={searchRef}>
      {/* Search Input Box */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 z-20" size={18} />
        <input
          type="text"
          placeholder="Search pages..."
          className="w-full bg-slate-100 border border-transparent rounded-2xl py-2.5 pl-12 pr-4 text-sm font-bold outline-none focus:bg-white focus:ring-4 ring-emerald-500/10 focus:border-emerald-500 transition-all"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
        />
        {query && (
            <button 
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-200 rounded-full text-slate-400"
            >
                <X size={14} />
            </button>
        )}
      </div>

      {/* Results Dropdown */}
      <AnimatePresence>
        {isOpen && query.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            // FIXED: Using "fixed" or "absolute" with very high z-index
            className="absolute left-0 right-0 top-full mt-2 bg-white rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.15)] border border-slate-100 overflow-hidden z-[9999] max-h-[70vh] flex flex-col"
          >
            <div className="overflow-y-auto p-2 no-scrollbar">
              {filteredResults.length > 0 ? (
                <>
                  <p className="px-4 py-2 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-50">
                    Suggested Pages
                  </p>
                  {filteredResults.map((result, index) => (
                    <div
                      key={index}
                      onClick={() => handleSelect(result.path)}
                      className="flex items-center justify-between p-3.5 hover:bg-emerald-500 group rounded-2xl cursor-pointer transition-all duration-200 mb-1"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 flex items-center justify-center bg-slate-50 rounded-xl text-slate-500 group-hover:bg-white/20 group-hover:text-white transition-colors">
                          {result.icon}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-700 group-hover:text-white transition-colors">
                            {result.label}
                          </p>
                          <p className="text-[10px] text-slate-400 group-hover:text-emerald-100 uppercase font-bold tracking-tight transition-colors">
                            {result.group}
                          </p>
                        </div>
                      </div>
                      <ArrowRight size={18} className="text-slate-300 group-hover:text-white group-hover:translate-x-1 transition-all" />
                    </div>
                  ))}
                </>
              ) : (
                <div className="p-10 text-center">
                  <div className="bg-slate-50 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Search size={20} className="text-slate-300" />
                  </div>
                  <p className="text-sm text-slate-500 font-bold">No results for "{query}"</p>
                  <p className="text-xs text-slate-400 mt-1">Try searching for 'Payout' or 'Drivers'</p>
                </div>
              )}
            </div>
            
            {/* Keyboard Help */}
            <div className="bg-slate-50 p-3 text-center hidden md:block">
               <p className="text-[10px] text-slate-400 font-bold">Click on any result to navigate</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminSearch;