import React, { useContext, useEffect, useState, useMemo } from "react";
import { AppContext } from "../context/AppContext";
import { 
  Plus, Ticket, Trash2, Power, PowerOff, Loader2, 
  Search, Calendar, ChevronLeft, ChevronRight,
  TrendingUp, Clock, MapPin, Percent, DollarSign, X, ChevronDown, Info,
  Zap, Sparkles, Target
} from "lucide-react";
import { toast } from "react-toastify";
import { motion, AnimatePresence } from "framer-motion";

const ManageOffers = () => {
  const { authAxios } = useContext(AppContext);
  const [offers, setOffers] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterTab, setFilterTab] = useState("active"); 
  const [expandedId, setExpandedId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 30;

  const [formData, setFormData] = useState({
    code: "", description: "", discountType: "percentage", discountValue: "",
    maxDiscount: 0, minFare: 0, expiryDate: "", usageLimit: 1000,
    perUserLimit: 1, firstRideOnly: false, city: "All",
  });

  const fetchOffers = async () => {
    setFetching(true);
    try {
      const { data } = await authAxios.get("/admin/offers/all");
      if (data.success) setOffers(data.offers);
    } catch (error) {
      toast.error("Database sync failed");
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => { fetchOffers(); }, []);

  const filteredOffers = useMemo(() => {
    const now = new Date();
    return offers.filter(offer => {
      const expiry = new Date(offer.expiryDate);
      const matchesSearch = offer.code.toLowerCase().includes(searchTerm.toLowerCase());
      if (!matchesSearch) return false;
      if (filterTab === "active") return offer.isActive && expiry >= now;
      if (filterTab === "upcoming") return !offer.isActive && expiry >= now;
      if (filterTab === "expired") return expiry < now;
      return true;
    });
  }, [offers, filterTab, searchTerm]);

  const paginatedOffers = filteredOffers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleToggleStatus = async (e, id) => {
    e.stopPropagation();
    try {
      const { data } = await authAxios.patch(`/admin/offers/toggle/${id}`);
      if (data.success) { toast.success("Status Updated"); fetchOffers(); }
    } catch (error) { toast.error("Update Failed"); }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm("Purge this coupon code?")) return;
    try {
      await authAxios.delete(`/admin/offers/${id}`);
      toast.success("Coupon Deleted");
      fetchOffers();
    } catch (error) { toast.error("Delete Failed"); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await authAxios.post("/admin/offers/create", formData);
      if (data.success) {
        toast.success("Deployed!"); setShowModal(false); fetchOffers();
        setFormData({ code: "", description: "", discountType: "percentage", discountValue: "", maxDiscount: 0, minFare: 0, expiryDate: "", usageLimit: 1000, perUserLimit: 1, firstRideOnly: false, city: "All" });
      }
    } catch (error) { toast.error("Creation Failed"); }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans selection:bg-indigo-100 relative overflow-x-hidden">
      {/* BACKGROUND DECORATION */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-indigo-200/30 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-purple-200/30 blur-[120px]" />
      </div>

      {/* STICKY GLOSSY HEADER */}
      <div className="sticky top-0 z-40 bg-white/60 backdrop-blur-2xl border-b border-white/40 px-4 py-4 md:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex flex-col">
            <h1 className="text-xl md:text-2xl font-black text-slate-900 tracking-tighter flex items-center gap-2">
              <Zap className="text-indigo-600 fill-indigo-600" size={20} />
              OFFER<span className="text-indigo-600">HUB</span>
            </h1>
            <p className="hidden md:block text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Campaign Management Terminal</p>
          </div>
          
          <button
            onClick={() => setShowModal(true)}
            className="hidden md:flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-2xl font-black text-[11px] uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-xl shadow-slate-200 active:scale-95"
          >
            <Plus size={18} /> Create New Protocol
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-8">
        {/* STATS GRID - NEW GLOSSY LOOK */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Live" val={offers.filter(o => o.isActive).length} icon={<Sparkles size={16}/>} color="indigo" />
          <StatCard label="Usage" val={offers.reduce((a, b) => a + b.usedCount, 0)} icon={<Ticket size={16}/>} color="emerald" />
          <StatCard label="Closed" val={offers.filter(o => new Date(o.expiryDate) < new Date()).length} icon={<Clock size={16}/>} color="rose" />
          <StatCard label="Reach" val="High" icon={<Target size={16}/>} color="amber" />
        </div>

        {/* SEARCH & FILTER BAR */}
        <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-[2.5rem] blur opacity-10 group-focus-within:opacity-25 transition duration-500"></div>
            <div className="relative space-y-4">
                <div className="relative">
                    <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                    <input 
                        type="text" placeholder="Search campaign code..." 
                        className="w-full pl-14 pr-6 py-5 bg-white/80 backdrop-blur-md border border-white rounded-[2rem] shadow-sm focus:ring-0 outline-none font-bold text-slate-700 placeholder:text-slate-300"
                        value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="flex bg-slate-200/40 backdrop-blur-md p-1.5 rounded-[1.5rem] border border-white/50">
                    {["active", "upcoming", "expired", "all"].map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setFilterTab(tab)}
                        className={`flex-1 py-3 rounded-[1.2rem] text-[10px] font-black uppercase tracking-widest transition-all ${filterTab === tab ? "bg-white text-indigo-600 shadow-md" : "text-slate-500 hover:text-slate-700"}`}
                    >
                        {tab}
                    </button>
                    ))}
                </div>
            </div>
        </div>

        {/* LIST AREA */}
        {fetching ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="relative">
                <Loader2 className="animate-spin text-indigo-500" size={48} />
                <div className="absolute inset-0 blur-xl bg-indigo-500/20 animate-pulse"></div>
            </div>
            <p className="mt-6 font-black text-[11px] uppercase tracking-[0.3em] text-slate-400">Syncing Data...</p>
          </div>
        ) : (
          <div className="space-y-5">
            <AnimatePresence mode="popLayout">
              {paginatedOffers.map((offer, idx) => (
                <CouponCard 
                  key={offer._id} 
                  offer={offer} 
                  isExpanded={expandedId === offer._id}
                  onClick={() => setExpandedId(expandedId === offer._id ? null : offer._id)}
                  onToggle={(e) => handleToggleStatus(e, offer._id)} 
                  onDelete={(e) => handleDelete(e, offer._id)}
                  index={idx}
                />
              ))}
            </AnimatePresence>
            
            {paginatedOffers.length === 0 && (
                <div className="text-center py-20 bg-white/40 rounded-[3rem] border-2 border-dashed border-slate-200">
                    <p className="font-black text-slate-400 uppercase tracking-widest">No Protocols Found</p>
                </div>
            )}
          </div>
        )}
      </div>

      {/* MOBILE FAB */}
      <button
        onClick={() => setShowModal(true)}
        className="md:hidden fixed bottom-6 right-6 w-16 h-16 bg-slate-900 text-white rounded-full flex items-center justify-center shadow-2xl z-50 active:scale-90 transition-transform"
      >
        <Plus size={28} />
      </button>

      {/* MODAL */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowModal(false)} className="absolute inset-0 bg-slate-900/40 backdrop-blur-md" />
            <motion.div 
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="relative bg-white/90 backdrop-blur-2xl w-full max-w-2xl rounded-t-[3rem] md:rounded-[3.5rem] p-8 md:p-12 shadow-2xl overflow-y-auto max-h-[95vh] border-t md:border border-white"
            >
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-black text-slate-900 tracking-tighter uppercase italic">Deploy <span className="text-indigo-600 underline decoration-indigo-200 underline-offset-8">Offer</span></h2>
                <button onClick={() => setShowModal(false)} className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-500"><X size={20}/></button>
              </div>
              
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormInput label="Campaign Code" value={formData.code} onChange={v => setFormData({...formData, code: v.toUpperCase()})} placeholder="E.G. SUMMER2024" full />
                <FormTextarea label="Campaign Intel" value={formData.description} onChange={v => setFormData({...formData, description: v})} placeholder="Detailed offer description..." full />
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Disc. Model</label>
                  <select className="w-full bg-slate-100 border-none rounded-2xl p-4 font-bold outline-none appearance-none" value={formData.discountType} onChange={e => setFormData({...formData, discountType: e.target.value})}>
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed (₹)</option>
                  </select>
                </div>
                <FormInput label="Magnitude" type="number" value={formData.discountValue} onChange={v => setFormData({...formData, discountValue: v})} />
                <FormInput label="Expiry Date" type="date" value={formData.expiryDate} onChange={v => setFormData({...formData, expiryDate: v})} />
                <FormInput label="Target Sector" value={formData.city} onChange={v => setFormData({...formData, city: v})} />
                
                <div className="md:col-span-2 pt-4">
                  <button type="submit" className="w-full py-5 bg-indigo-600 text-white rounded-[2rem] font-black uppercase tracking-[0.2em] shadow-xl shadow-indigo-200 hover:bg-slate-900 transition-colors">Authorize Deployment</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// HELPER COMPONENTS
const StatCard = ({ label, val, icon, color }) => {
    const colors = {
        indigo: "bg-indigo-500 shadow-indigo-200 text-indigo-500",
        emerald: "bg-emerald-500 shadow-emerald-200 text-emerald-500",
        rose: "bg-rose-500 shadow-rose-200 text-rose-500",
        amber: "bg-amber-500 shadow-amber-200 text-amber-500"
    };
    return (
        <div className="relative group overflow-hidden bg-white/70 backdrop-blur-md p-5 rounded-[2rem] border border-white shadow-sm transition-all hover:shadow-xl hover:-translate-y-1">
            <div className={`w-10 h-10 rounded-2xl ${colors[color]} bg-opacity-10 flex items-center justify-center mb-3`}>
                {icon}
            </div>
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
            <p className="text-2xl font-black text-slate-800 tracking-tighter">{val}</p>
            {/* Glossy Reflection */}
            <div className="absolute top-0 -inset-full h-full w-1/2 z-5 block transform -skew-x-12 bg-gradient-to-r from-transparent to-white opacity-20 group-hover:animate-shine" />
        </div>
    );
};

const CouponCard = ({ offer, isExpanded, onClick, onToggle, onDelete, index }) => {
  const usage = Math.min((offer.usedCount / (offer.usageLimit || 1)) * 100, 100);
  const isExpired = new Date(offer.expiryDate) < new Date();

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.03 }}
      onClick={onClick}
      className={`relative group bg-white/70 backdrop-blur-xl rounded-[2.5rem] border transition-all cursor-pointer overflow-hidden 
        ${isExpanded ? 'border-indigo-200 shadow-2xl ring-4 ring-indigo-50' : 'border-white shadow-md hover:border-indigo-100 hover:shadow-lg'} 
        ${isExpired ? 'grayscale-[0.8] opacity-70' : ''}`}
    >
      {/* Glossy inner shine */}
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-white to-transparent opacity-40"></div>
      
      <div className="p-6 md:p-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-5">
            <div className={`w-14 h-14 rounded-3xl flex items-center justify-center shadow-inner transition-colors ${offer.isActive ? 'bg-indigo-600 text-white shadow-indigo-200' : 'bg-slate-200 text-slate-500'}`}>
              <Ticket size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-black text-slate-900 uppercase tracking-tighter leading-none">{offer.code}</h3>
                {offer.isActive && <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />}
              </div>
              <p className="text-[11px] font-black text-indigo-600 uppercase mt-2 bg-indigo-50 px-3 py-1 rounded-full inline-block">
                {offer.discountType === 'percentage' ? `${offer.discountValue}% DISCOUNT` : `₹${offer.discountValue} FLAT OFF`}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
             {!isExpanded && (
                 <div className="hidden md:flex flex-col items-end">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Valid Until</p>
                    <p className="text-xs font-bold text-slate-700">{new Date(offer.expiryDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                 </div>
             )}
             <div className={`p-2 rounded-full transition-colors ${isExpanded ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                <ChevronDown size={20} className={`transition-transform duration-500 ${isExpanded ? 'rotate-180' : ''}`} />
             </div>
          </div>
        </div>

        <AnimatePresence>
          {isExpanded && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mt-8 pt-8 border-t border-slate-100 space-y-6"
            >
              <div className="bg-slate-50/50 p-5 rounded-3xl border border-slate-100">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">Campaign Description</p>
                <p className="text-sm font-semibold text-slate-600 leading-relaxed italic">"{offer.description}"</p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <InfoBox label="Threshold" val={`₹${offer.minFare}`} icon={<DollarSign size={10}/>} />
                <InfoBox label="Max Cap" val={offer.maxDiscount > 0 ? `₹${offer.maxDiscount}` : 'Uncapped'} icon={<Info size={10}/>} />
                <InfoBox label="Inventory" val={`${offer.usageLimit}`} icon={<Target size={10}/>} />
                <InfoBox label="Zone" val={offer.city} icon={<MapPin size={10}/>} />
              </div>

              {/* Progress Bar */}
              <div className="bg-slate-50 p-5 rounded-3xl">
                 <div className="flex justify-between text-[10px] font-black uppercase text-slate-500 mb-3">
                    <span className="flex items-center gap-2"><TrendingUp size={12}/> Utilization Rate</span>
                    <span>{offer.usedCount} / {offer.usageLimit} Redeemed</span>
                 </div>
                 <div className="h-3 bg-white rounded-full overflow-hidden shadow-sm border border-slate-100">
                    <motion.div 
                        initial={{ width: 0 }} 
                        animate={{ width: `${usage}%` }} 
                        className={`h-full relative ${usage > 85 ? 'bg-rose-500' : 'bg-indigo-600'}`}
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent" />
                    </motion.div>
                 </div>
              </div>

              <div className="flex gap-3">
                <button 
                    onClick={onToggle} 
                    className={`flex-[3] py-4 rounded-[1.5rem] font-black text-[11px] uppercase tracking-widest flex items-center justify-center gap-3 transition-all active:scale-95 shadow-lg
                    ${offer.isActive ? 'bg-rose-50 text-rose-600 shadow-rose-100' : 'bg-emerald-50 text-emerald-600 shadow-emerald-100'}`}
                >
                  {offer.isActive ? <><PowerOff size={16}/> Terminate Protocol</> : <><Power size={16}/> Initiate Protocol</>}
                </button>
                <button 
                    onClick={onDelete} 
                    className="flex-1 bg-slate-900 text-white rounded-[1.5rem] flex items-center justify-center hover:bg-rose-600 transition-all shadow-xl shadow-slate-200 active:scale-95"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!isExpanded && (
            <div className="flex items-center justify-between mt-6">
                <div className="flex gap-2">
                    {offer.firstRideOnly && <span className="bg-amber-100 text-amber-700 text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-tighter">New Users Only</span>}
                    <span className="flex items-center gap-1.5 text-[9px] font-black text-slate-400 uppercase tracking-tighter bg-slate-50 px-3 py-1 rounded-full border border-slate-100">
                        <MapPin size={10}/> {offer.city}
                    </span>
                </div>
                <div className="md:hidden">
                     <p className="text-[9px] font-black text-slate-400 uppercase text-right">Expires</p>
                     <p className="text-[10px] font-bold text-slate-700">{new Date(offer.expiryDate).toLocaleDateString()}</p>
                </div>
            </div>
        )}
      </div>
    </motion.div>
  );
};

const InfoBox = ({ label, val, icon }) => (
    <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm">
        <p className="text-[8px] font-black text-slate-400 uppercase mb-1 flex items-center gap-1">{icon} {label}</p>
        <p className="text-xs font-black text-slate-800 uppercase tracking-tighter">{val}</p>
    </div>
);

const FormInput = ({ label, value, onChange, placeholder, type = "text", full = false }) => (
    <div className={`${full ? 'md:col-span-2' : ''} space-y-2`}>
        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{label}</label>
        <input 
            required type={type} 
            className="w-full bg-slate-100 rounded-2xl p-4 font-bold text-slate-700 border-2 border-transparent focus:border-indigo-200 focus:bg-white transition-all outline-none" 
            placeholder={placeholder} 
            value={value} 
            onChange={e => onChange(e.target.value)} 
        />
    </div>
);

const FormTextarea = ({ label, value, onChange, placeholder, full = false }) => (
    <div className={`${full ? 'md:col-span-2' : ''} space-y-2`}>
        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{label}</label>
        <textarea 
            required 
            rows="3"
            className="w-full bg-slate-100 rounded-2xl p-4 font-bold text-slate-700 border-2 border-transparent focus:border-indigo-200 focus:bg-white transition-all outline-none resize-none" 
            placeholder={placeholder} 
            value={value} 
            onChange={e => onChange(e.target.value)} 
        />
    </div>
);

export default ManageOffers;