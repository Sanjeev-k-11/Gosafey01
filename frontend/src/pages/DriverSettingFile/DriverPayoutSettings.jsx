import React, { useState, useContext, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ArrowLeft, Landmark, Smartphone, Hash, 
  ShieldCheck, Save, Loader2, CreditCard, 
  Building2, Zap, ZapOff, CheckCircle2, Clock, 
  ChevronRight, Sparkles, Fingerprint
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AppContext } from "../../context/AppContext";
import toast from "react-hot-toast";

const DriverPayoutSettings = () => {
  const navigate = useNavigate();
  const { authAxios, driverData, setDriverData } = useContext(AppContext);
  
  const [loading, setLoading] = useState(false);
  const [payoutMethod, setPayoutMethod] = useState("upi");
  const [isAutoPayoutEnabled, setIsAutoPayoutEnabled] = useState(false);

  const [formData, setFormData] = useState({
    upiId: "",
    bankName: "",
    accountNumber: "",
    ifscCode: "",
  });

  const isLinked = !!driverData?.razorpayAccountId;
  const hasSettings = !!(driverData?.payoutSettings?.accountNumber || driverData?.payoutSettings?.upiId);
  const isPending = !isLinked && isAutoPayoutEnabled && hasSettings;

  useEffect(() => {
    if (driverData) {
      setFormData({
        upiId: driverData.payoutSettings?.upiId || driverData.upiId || "",
        bankName: driverData.payoutSettings?.bankName || "",
        accountNumber: driverData.payoutSettings?.accountNumber || "",
        ifscCode: driverData.payoutSettings?.ifscCode || "",
      });
      if (driverData.payoutSettings?.accountNumber) setPayoutMethod("bank");
      if (driverData.razorpayAccountId) setIsAutoPayoutEnabled(true);
    }
  }, [driverData]);

  const handleSaveRequest = async () => {
    setLoading(true);
    try {
      const res = await authAxios.put("/driver/update-payout", formData);
      setDriverData(res.data.driver);
      toast.success(isAutoPayoutEnabled ? "Verification Request Sent" : "Settings Saved");
    } catch (e) {
      toast.error("Network synchronization failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-20 relative overflow-hidden">
      
      {/* GLOSSY BACKGROUND DECORATION */}
      <div className="fixed inset-0 -z-10 overflow-hidden">
          <div className="absolute top-[-10%] left-[-10%] w-[70%] h-[60%] bg-blue-100/50 blur-[120px] rounded-full animate-pulse" />
          <div className="absolute bottom-[-5%] right-[-5%] w-[60%] h-[50%] bg-indigo-100/50 blur-[120px] rounded-full" />
          <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-pink-50/50 blur-[100px] rounded-full" />
      </div>

      {/* STICKY GLOSSY HEADER */}
      <header className="p-6 flex items-center justify-between sticky top-0 bg-white/70 backdrop-blur-md z-50 border-b border-white/40">
        <div className="flex items-center gap-4">
            <motion.button 
                whileTap={{ scale: 0.9 }}
                onClick={() => navigate(-1)} 
                className="p-3 bg-white shadow-sm border border-slate-100 rounded-2xl text-slate-600"
            >
                <ArrowLeft size={20} />
            </motion.button>
            <h1 className="text-xl font-black italic tracking-tighter uppercase text-slate-800">Finance <span className="text-indigo-600">Hub</span></h1>
        </div>
        <div className="p-2 bg-indigo-50 rounded-full text-indigo-600">
            <Sparkles size={20} />
        </div>
      </header>

      <div className="max-w-xl mx-auto p-6 space-y-8">

        {/* PREMIUM STATUS CARD */}
        <motion.div 
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`relative p-8 rounded-[3rem] border-2 transition-all duration-500 overflow-hidden shadow-2xl
            ${isLinked ? 'border-emerald-200 bg-white/80' : 
              isPending ? 'border-amber-200 bg-white/80' : 
              'border-white bg-white/60'}`}
        >
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 blur-3xl rounded-full -mr-10 -mt-10" />
            
            <div className="flex items-center justify-between relative z-10">
                <div className="space-y-1">
                    <p className={`text-[10px] font-black uppercase tracking-widest ${isLinked ? 'text-emerald-600' : 'text-slate-400'}`}>Integration Status</p>
                    <h2 className={`text-3xl font-black italic uppercase tracking-tighter flex items-center gap-2 
                        ${isLinked ? 'text-emerald-600' : isPending ? 'text-amber-500' : 'text-slate-800'}`}>
                        {isLinked ? 'Linked' : isPending ? 'In Review' : 'Standby'}
                    </h2>
                </div>
                <div className={`w-16 h-16 rounded-[1.8rem] flex items-center justify-center border-4 transition-all
                    ${isLinked ? 'bg-emerald-50 border-white text-emerald-500 shadow-lg shadow-emerald-100' : 
                      isPending ? 'bg-amber-50 border-white text-amber-500 shadow-lg shadow-amber-100' : 
                      'bg-slate-50 border-white text-slate-300 shadow-sm'}`}>
                    {isLinked ? <Zap size={32} fill="currentColor" /> : isPending ? <Clock size={32} /> : <ZapOff size={32} />}
                </div>
            </div>
            
            <div className="mt-6 flex items-center gap-3 p-3 bg-white/40 rounded-2xl border border-white/60">
                <ShieldCheck className={isLinked ? 'text-emerald-500' : 'text-slate-300'} size={16} />
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-tight">
                    {isLinked ? "Verification Complete: settlements live" : 
                     isPending ? "Manual Audit: Admin is reviewing docs" : 
                     "Configure payout to enable settlements"}
                </p>
            </div>
        </motion.div>

        {/* INPUT FORM PANEL */}
        <div className="bg-white/70 border border-white backdrop-blur-xl rounded-[3rem] p-8 space-y-8 shadow-xl relative">
            <div className="flex bg-slate-100/50 p-1.5 rounded-[1.8rem] border border-slate-200/50">
                <button 
                    onClick={() => setPayoutMethod("upi")} 
                    className={`flex-1 py-4 rounded-[1.5rem] font-black text-[11px] uppercase tracking-widest transition-all 
                    ${payoutMethod === 'upi' ? 'bg-white shadow-md text-indigo-600' : 'text-slate-400'}`}>
                    <div className="flex items-center justify-center gap-2">
                        <Smartphone size={14} /> UPI ID
                    </div>
                </button>
                <button 
                    onClick={() => setPayoutMethod("bank")} 
                    className={`flex-1 py-4 rounded-[1.5rem] font-black text-[11px] uppercase tracking-widest transition-all 
                    ${payoutMethod === 'bank' ? 'bg-white shadow-md text-indigo-600' : 'text-slate-400'}`}>
                    <div className="flex items-center justify-center gap-2">
                        <Building2 size={14} /> Bank Transfer
                    </div>
                </button>
            </div>

            <AnimatePresence mode="wait">
                <motion.div 
                    key={payoutMethod} 
                    initial={{ opacity: 0, x: payoutMethod === 'upi' ? -20 : 20 }} 
                    animate={{ opacity: 1, x: 0 }} 
                    className="space-y-5"
                >
                    {payoutMethod === "upi" ? (
                        <div className="group space-y-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase ml-2 tracking-widest">Global UPI Handle</label>
                            <div className="flex items-center gap-4 bg-white p-5 rounded-3xl border border-slate-100 shadow-sm group-focus-within:ring-4 ring-indigo-500/5 group-focus-within:border-indigo-200 transition-all">
                                <CreditCard className="text-indigo-400" size={24} />
                                <input 
                                    className="bg-transparent flex-1 outline-none text-base font-bold text-slate-700 placeholder:text-slate-200" 
                                    placeholder="captain@okaxis" 
                                    value={formData.upiId} 
                                    onChange={(e) => setFormData({...formData, upiId: e.target.value})} 
                                />
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <FormInput label="Institution Name" icon={Landmark} placeholder="HDFC Bank" value={formData.bankName} onChange={(val) => setFormData({...formData, bankName: val})} />
                            <FormInput label="Account Number" icon={Hash} placeholder="501004..." type="number" value={formData.accountNumber} onChange={(val) => setFormData({...formData, accountNumber: val})} />
                            <FormInput label="IFSC Protocol" icon={ShieldCheck} placeholder="HDFC000123" isUpper value={formData.ifscCode} onChange={(val) => setFormData({...formData, ifscCode: val})} />
                        </div>
                    )}
                </motion.div>
            </AnimatePresence>

            {/* TOGGLE SECTION */}
            <div className={`p-6 rounded-[2.5rem] border transition-all ${isAutoPayoutEnabled ? 'bg-indigo-50/50 border-indigo-100' : 'bg-slate-50 border-slate-100'}`}>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className={`p-3 rounded-2xl shadow-sm ${isAutoPayoutEnabled ? 'bg-indigo-600 text-white' : 'bg-white text-slate-300'}`}>
                            <Zap size={20} fill={isAutoPayoutEnabled ? "currentColor" : "none"} />
                        </div>
                        <div>
                            <h4 className="text-[12px] font-black uppercase text-slate-800">Direct Settlements</h4>
                            <p className="text-[10px] text-slate-500 font-medium">Auto-transfer 75% earnings</p>
                        </div>
                    </div>
                    <button 
                        onClick={() => !isLinked && setIsAutoPayoutEnabled(!isAutoPayoutEnabled)} 
                        className={`w-14 h-8 rounded-full relative p-1 transition-all ${isAutoPayoutEnabled ? 'bg-indigo-600' : 'bg-slate-200'} ${isLinked ? 'opacity-30' : ''}`}
                    >
                        <motion.div 
                            animate={{ x: isAutoPayoutEnabled ? 24 : 0 }} 
                            className="w-6 h-6 bg-white rounded-full shadow-lg" 
                        />
                    </button>
                </div>
            </div>
        </div>
 
        <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={handleSaveRequest}
            disabled={loading || isLinked}
            className={`w-full py-6 rounded-[2rem] font-black uppercase italic tracking-tighter flex items-center justify-center gap-3 shadow-2xl transition-all
            ${isLinked ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed' : 
              'bg-slate-900 text-white hover:bg-black shadow-slate-300'}`}
        >
            {loading ? <Loader2 size={24} className="animate-spin" /> : 
             isLinked ? <>Account Synchronized <CheckCircle2 size={20} /></> :
             <>Save & {isAutoPayoutEnabled ? 'Request Link' : 'Secure Details'} <Save size={20} /></>}
        </motion.button>

        {/* SECURITY INFO FOOTER */}
        <div className="text-center space-y-4 pt-4">
            <div className="flex items-center justify-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                <Fingerprint size={14} /> Biometric Security Enabled
            </div>
            <p className="text-[9px] text-slate-400 px-10 leading-relaxed font-bold">
                Your financial data is encrypted using <span className="text-slate-800 underline uppercase">PCI-DSS Standards</span>. Razorpay handles all banking communication.
            </p>
        </div>
      </div>
    </div>
  );
};
 
const FormInput = ({ label, icon: Icon, placeholder, value, onChange, type = "text", isUpper = false }) => (
    <div className="space-y-1.5 group">
        <label className="text-[9px] font-black text-slate-400 uppercase ml-4 tracking-widest">{label}</label>
        <div className="flex items-center gap-4 bg-white p-5 rounded-[1.8rem] border border-slate-100 shadow-sm group-focus-within:border-indigo-400 transition-all">
            <Icon className="text-slate-300 group-focus-within:text-indigo-500" size={20} />
            <input 
                type={type}
                className={`bg-transparent flex-1 outline-none text-sm font-bold text-slate-700 placeholder:text-slate-200 ${isUpper ? 'uppercase' : ''}`}
                placeholder={placeholder}
                value={value}
                onChange={(e) => onChange(isUpper ? e.target.value.toUpperCase() : e.target.value)}
            />
        </div>
    </div>
);

export default DriverPayoutSettings;