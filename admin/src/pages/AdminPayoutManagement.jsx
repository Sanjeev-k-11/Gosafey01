import React, { useState, useEffect, useContext } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Landmark, CheckCircle, Clock, ExternalLink, 
  Loader2, Search, ChevronDown, User, Smartphone, 
  FileText, ShieldCheck, Filter, Eye, X 
} from "lucide-react";
import { AppContext } from "../context/AppContext";
import { toast } from "react-hot-toast";
import { useNavigate } from "react-router-dom";

const AdminPayoutManagement = () => { 
  const Navigation=useNavigate();
  const { authAxios } = useContext(AppContext);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [btnLoading, setBtnLoading] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedId, setExpandedId] = useState(null); // Row expansion
  const [filterMode, setFilterMode] = useState("all"); // 'all' or 'linked'

  const fetchDrivers = async () => {
    try {
      // Fetching from your existing admin endpoint
      const { data } = await authAxios.get("/driver/drivers");
      if (data.success) {
        // Filter: We only want drivers who have at least attempted to provide payout settings
        setDrivers(data.drivers);
      }
    } catch (error) {
      toast.error("Failed to load driver data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDrivers(); }, []);

  const handleLinkToRazorpay = async (driverId) => {
    setBtnLoading(driverId);
    try {
      // Backend route we defined earlier
      const { data } = await authAxios.post("/admin/payout/link-driver", { driverId });
      if (data.success) {
        toast.success("Driver linked to Razorpay successfully!");
        fetchDrivers();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Razorpay integration failed");
    } finally {
      setBtnLoading(null);
    }
  };

  const filteredDrivers = drivers.filter(d => {
    const matchesSearch = d.fullName.toLowerCase().includes(searchTerm.toLowerCase()) || d.phone.includes(searchTerm);
    if (filterMode === "linked") return matchesSearch && d.razorpayAccountId;
    return matchesSearch;
  });

  if (loading) return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center">
      <Loader2 className="animate-spin text-indigo-500 mb-4" size={40} />
      <p className="text-gray-500 font-black uppercase tracking-widest text-xs">Loading Payout Vault...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans p-4 md:p-10 relative overflow-hidden">
      
      {/* Background Glows */}
      <div className="fixed top-0 left-0 w-full h-full -z-10">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-600/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-600/5 blur-[120px] rounded-full" />
      </div>

      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* --- HEADER --- */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white/5 border border-white/10 p-8 rounded-[2.5rem] backdrop-blur-xl shadow-2xl">
          <div>
              <h1 className="text-3xl font-black italic uppercase tracking-tighter">
                Payout <span className="text-indigo-500">Control Center</span>
              </h1>
              <p className="text-gray-500 text-xs font-bold uppercase mt-1 tracking-widest">
                Verify documents & connect drivers to automatic settlements
              </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* Search Glass */}
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-indigo-500 transition-all" size={18} />
              <input 
                type="text" 
                placeholder="Search Name / Phone..." 
                className="bg-black/40 border border-white/5 pl-12 pr-6 py-4 rounded-2xl w-full md:w-64 outline-none focus:border-indigo-500/50 transition-all text-sm font-bold"
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* Filter Toggle */}
            <button 
              onClick={() => setFilterMode(filterMode === 'all' ? 'linked' : 'all')}
              className={`flex items-center gap-2 px-6 py-4 rounded-2xl border font-black text-[10px] uppercase tracking-widest transition-all ${filterMode === 'linked' ? 'bg-emerald-500 border-emerald-400 text-black shadow-[0_0_20px_rgba(16,185,129,0.3)]' : 'bg-white/5 border-white/10 text-white'}`}
            >
              <Filter size={16} /> {filterMode === 'all' ? 'Show Linked Only' : 'Show All Drivers'}
            </button>
          </div>
        </header>

        {/* --- TABLE / LIST --- */}
        <div className="space-y-4">
          <AnimatePresence>
            {filteredDrivers.map((driver) => (
              <motion.div 
                key={driver._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                layout
                className={`group border transition-all duration-500 rounded-[2rem] overflow-hidden backdrop-blur-md
                  ${expandedId === driver._id ? 'bg-white/10 border-white/20' : 'bg-white/5 border-white/5 hover:border-white/20'}`}
              >
                {/* Visible Row */}
                <div 
                  onClick={() => setExpandedId(expandedId === driver._id ? null : driver._id)}
                  className="p-6 md:p-8 flex flex-wrap items-center justify-between gap-6 cursor-pointer"
                >
                  <div className="flex items-center gap-5">
                    <div className="w-14 h-14 bg-black/40 rounded-2xl border border-white/10 flex items-center justify-center relative overflow-hidden">
                       {driver.profilePhoto?.url ? (
                         <img src={driver.profilePhoto.url} className="w-full h-full object-cover" />
                       ) : <User className="text-gray-700" />}
                    </div>
                    <div>
                      <h3 className="text-lg font-black uppercase italic tracking-tighter leading-none">{driver.fullName}</h3>
                      <p className="text-xs font-bold text-gray-500 mt-1 uppercase tracking-widest">{driver.phone}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-8">
                    {/* Status Badge */}
                    <div className={`flex items-center gap-2 px-4 py-2 rounded-full border text-[10px] font-black uppercase italic tracking-widest
                      ${driver.razorpayAccountId ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.1)]' : 'bg-amber-500/10 border-amber-500/20 text-amber-500'}`}>
                      {driver.razorpayAccountId ? <CheckCircle size={14} /> : <Clock size={14} />}
                      {driver.razorpayAccountId ? 'System Active' : 'Pending Link'}
                    </div>

                    <ChevronDown className={`text-gray-600 transition-transform duration-500 ${expandedId === driver._id ? 'rotate-180' : ''}`} />
                  </div>
                </div>

                {/* Expanded Details View */}
                <AnimatePresence>
                  {expandedId === driver._id && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="border-t border-white/10 bg-black/20"
                    >
                      <div className="p-8 grid grid-cols-1 md:grid-cols-3 gap-8">
                        
                        {/* Column 1: Payout Setup */}
                        <div className="space-y-4">
                           <h4 className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.2em] flex items-center gap-2">
                             <Landmark size={14}/> Settlement Account
                           </h4>
                           <div className="bg-white/5 border border-white/5 p-5 rounded-3xl space-y-3">
                              {driver.payoutSettings?.accountNumber ? (
                                <>
                                  <DetailItem label="Bank" value={driver.payoutSettings.bankName} />
                                  <DetailItem label="A/C No" value={driver.payoutSettings.accountNumber} isSensitive />
                                  <DetailItem label="IFSC" value={driver.payoutSettings.ifscCode} highlight />
                                </>
                              ) : (
                                <DetailItem label="UPI ID" value={driver.upiId || "Not Set"} highlight />
                              )}
                           </div>
                        </div>

                        {/* Column 2: Documents */}
                        <div className="space-y-4">
                           <h4 className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.2em] flex items-center gap-2">
                             <FileText size={14}/> Documents Verified
                           </h4>
                           <div className="flex gap-3">
                             <DocBadge label="License" status={driver.documents?.license?.status} />
                             <DocBadge label="RC Book" status={driver.documents?.rcBook?.status} />
                             <DocBadge label="Aadhar" status={driver.documents?.aadhar?.status} />
                           </div>
                           <p className="text-[9px] text-gray-500 font-bold uppercase leading-relaxed">
                             Please verify that document names match the bank account holder name before linking.
                           </p>
                        </div>

                        {/* Column 3: Actions */}
                        <div className="flex flex-col justify-end space-y-4">
                           {driver.razorpayAccountId ? (
                             <div className="bg-emerald-500/10 border border-emerald-500/20 p-5 rounded-3xl flex flex-col items-center text-center">
                                <CheckCircle className="text-emerald-500 mb-2" size={30} />
                                <p className="text-[10px] font-black text-emerald-500 uppercase">Linked Successfully</p>
                                <p className="text-[8px] text-gray-400 mt-1 uppercase">ID: {driver.razorpayAccountId}</p>
                             </div>
                           ) : (
                             <button 
                                onClick={() => handleLinkToRazorpay(driver._id)}
                                disabled={btnLoading === driver._id}
                                className="w-full bg-indigo-600 hover:bg-indigo-700 py-5 rounded-3xl font-black uppercase italic tracking-tighter flex items-center justify-center gap-3 shadow-2xl shadow-indigo-600/20 transition-all active:scale-95"
                              >
                                {btnLoading === driver._id ? <Loader2 className="animate-spin" /> : <><ExternalLink size={20}/> Verify & Link to Razorpay</>}
                             </button>
                           )}
                           
                           <button onClick={()=>Navigation(`/driver-profile/${driver._id}`)} className="w-full bg-white/5 border border-white/10 py-4 rounded-3xl font-black text-[10px] uppercase tracking-widest hover:bg-white/10 transition-all">
                             View Driver Full Profile
                           </button>
                        </div>

                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {filteredDrivers.length === 0 && (
          <div className="py-20 text-center bg-white/5 rounded-[2.5rem] border border-dashed border-white/10">
            <X size={40} className="mx-auto text-gray-800 mb-4" />
            <p className="text-gray-600 font-black uppercase tracking-widest text-xs">No matching driver records found</p>
          </div>
        )}

      </div>
    </div>
  );
};

// Helper Components
const DetailItem = ({ label, value, isSensitive, highlight }) => (
  <div>
    <p className="text-[8px] font-bold text-gray-500 uppercase tracking-widest">{label}</p>
    <p className={`text-xs font-black uppercase mt-0.5 ${highlight ? 'text-emerald-500' : 'text-white'}`}>
      {isSensitive ? `****${value.toString().slice(-4)}` : value}
    </p>
  </div>
);

const DocBadge = ({ label, status }) => (
  <div className={`flex-1 p-3 rounded-2xl border text-center ${status === 'approved' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' : 'bg-amber-500/10 border-amber-500/20 text-amber-500'}`}>
    <p className="text-[8px] font-black uppercase tracking-tighter">{label}</p>
    <div className="flex justify-center mt-1">
      {status === 'approved' ? <ShieldCheck size={12} /> : <Clock size={12} />}
    </div>
  </div>
);

export default AdminPayoutManagement;