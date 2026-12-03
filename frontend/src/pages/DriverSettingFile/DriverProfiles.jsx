import React, { useState, useContext, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ArrowLeft, User, Mail, Phone, MapPin, 
  ShieldCheck, Star, HeartPulse, Save, 
  Loader2, Siren, Plus, Trash2, Camera, ChevronRight
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AppContext } from "../../context/AppContext"; 
import toast from "react-hot-toast";

const DriverProfiles = () => {
  const navigate = useNavigate();
  const { authAxios, driverData, setDriverData } = useContext(AppContext);
  
  const [loading, setLoading] = useState(false);
  const [isAddingEmergency, setIsAddingEmergency] = useState(false);

  const [formData, setFormData] = useState({
    email: "",
    currentAddress: "",
    emergencyContact: { name: "", phone: "" }
  });

  // --- LOGIC: SYNC FROM BACKEND (UNTOUCHED) ---
  useEffect(() => {
    if (driverData) {
      const hasContact = !!(driverData.emergencyContact?.name || driverData.emergencyContact?.phone);
      setIsAddingEmergency(hasContact); 
      setFormData({
        email: driverData.email || "",
        currentAddress: driverData.currentAddress || "",
        emergencyContact: {
          name: driverData.emergencyContact?.name || "",
          phone: driverData.emergencyContact?.phone || ""
        }
      });
    }
  }, [driverData]);

  // --- LOGIC: UPDATE HANDLER (UNTOUCHED) ---
  const handleUpdate = async () => {
    if (isAddingEmergency) {
      if (!formData.emergencyContact.name || !formData.emergencyContact.phone) {
        return toast.error("Provide Emergency Name & Number");
      }
      if (formData.emergencyContact.phone.length !== 10) {
        return toast.error("Number must be 10 digits");
      }
    }

    setLoading(true);
    try {
      const payload = {
        ...formData,
        emergencyContact: isAddingEmergency ? formData.emergencyContact : { name: "", phone: "" }
      };

      const res = await authAxios.put("/driver/update-profile", payload);
      if (res.data.success) {
        setDriverData(res.data.driver);
        toast.success("Profile Securely Updated");
      }
    } catch (e) {
      toast.error(e.response?.data?.message || "Update Failed");
    } finally {
      setLoading(false);
    }
  };

  if (!driverData) return (
    <div className="h-screen bg-white flex flex-col items-center justify-center gap-4">
      <Loader2 className="animate-spin text-indigo-600" size={32} />
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Loading Identity...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-24">
      
      {/* --- PREMIUM GLOSSY HEADER --- */}
      <header className="sticky top-0 z-50 bg-white/70 backdrop-blur-xl border-b border-slate-100 px-6 py-4">
        <div className="max-w-xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-4">
                <button onClick={() => navigate(-1)} className="p-2.5 bg-white shadow-sm border border-slate-100 rounded-2xl active:scale-90 transition-all">
                    <ArrowLeft size={20} className="text-slate-600" />
                </button>
                <h1 className="text-xl font-bold tracking-tight text-slate-800">Account Details</h1>
            </div>
            <button 
                onClick={handleUpdate} 
                disabled={loading} 
                className="bg-indigo-600 text-white p-3 rounded-2xl active:scale-95 transition-all disabled:opacity-50 shadow-lg shadow-indigo-100"
            >
                {loading ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />}
            </button>
        </div>
      </header>

      <div className="max-w-xl mx-auto p-5 space-y-6">

        {/* --- PROFILE IDENTITY CARD --- */}
        <div className="bg-white border border-slate-100 rounded-[3rem] p-8 shadow-xl shadow-slate-200/50 text-center relative overflow-hidden">
            <div className="absolute top-6 right-8 flex items-center gap-1.5 bg-amber-50 px-3 py-1 rounded-full border border-amber-100">
                <Star size={12} className="text-amber-500 fill-amber-500" />
                <span className="text-[11px] font-black text-amber-700">{driverData.rating?.average || "5.0"}</span>
            </div>
            
            <div className="relative inline-block mb-6 mt-4">
                <div className="w-28 h-28 rounded-[2.5rem] bg-slate-50 border-4 border-white shadow-lg p-1 overflow-hidden">
                    <img 
                        src={driverData.profilePhoto?.url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${driverData.fullName}`} 
                        className="w-full h-full object-cover rounded-[2rem]" 
                        alt="Profile" 
                    />
                </div>
                {driverData.profilePhoto?.verified && (
                    <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-white p-1.5 rounded-xl border-4 border-white shadow-sm">
                        <ShieldCheck size={18} />
                    </div>
                )}
            </div>
            
            <h2 className="text-3xl font-black tracking-tight text-slate-800">{driverData.fullName}</h2>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-2">
                ID NO: {driverData._id.slice(-8).toUpperCase()}
            </p>
        </div>

        {/* --- CORE INFO SECTION --- */}
        <div className="space-y-4">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest px-4 italic">Security Settings</h3>
            
            <div className="bg-white border border-slate-100 rounded-[2.5rem] p-4 space-y-2 shadow-sm">
                {/* READ-ONLY PHONE */}
                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-[1.8rem] border border-slate-100/50">
                    <div className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center text-slate-400 shadow-sm">
                        <Phone size={18}/>
                    </div>
                    <div className="flex-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase">Mobile Number</label>
                        <p className="text-sm font-bold text-slate-600">+91 {driverData.phone}</p>
                    </div>
                </div>

                {/* EDITABLE EMAIL */}
                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-[1.8rem] border border-slate-100/50 group focus-within:bg-white focus-within:ring-2 ring-indigo-500/10 transition-all">
                    <div className="w-10 h-10 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 shadow-sm">
                        <Mail size={18}/>
                    </div>
                    <div className="flex-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase">Email Address</label>
                        <input 
                            type="email" 
                            className="w-full bg-transparent text-sm font-bold outline-none text-slate-800" 
                            value={formData.email} 
                            onChange={(e) => setFormData({...formData, email: e.target.value})} 
                        />
                    </div>
                </div>
            </div>
        </div>

        {/* --- EMERGENCY SAFETY SECTION --- */}
        <div className="space-y-4">
            <h3 className="text-[11px] font-bold text-red-500 uppercase tracking-widest px-4 italic flex items-center gap-2">
               <Siren size={14} /> Emergency Protocol
            </h3>
            
            <div className="bg-white border border-slate-100 rounded-[2.5rem] p-6 shadow-sm">
                <AnimatePresence mode="wait">
                    {!isAddingEmergency ? (
                        <motion.div 
                            key="add-btn" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="flex flex-col items-center py-4 text-center"
                        >
                            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center text-red-400 mb-4 border border-red-100">
                                <HeartPulse size={32} />
                            </div>
                            <p className="text-[11px] font-bold text-slate-400 mb-6 uppercase tracking-tight">SOS Contact is Empty</p>
                            <button 
                                onClick={() => setIsAddingEmergency(true)}
                                className="flex items-center gap-2 bg-red-600 text-white px-8 py-4 rounded-[1.5rem] font-bold text-[11px] uppercase tracking-widest active:scale-95 transition-all shadow-lg shadow-red-100"
                            >
                                <Plus size={16} /> Setup SOS Number
                            </button>
                        </motion.div>
                    ) : (
                        <motion.div 
                            key="fields" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                            className="space-y-4"
                        >
                            <div className="flex justify-between items-center px-2 mb-2">
                                <span className="text-[10px] font-black text-red-400 uppercase italic">Contact Details</span>
                                <button 
                                    onClick={() => { setIsAddingEmergency(false); setFormData({...formData, emergencyContact: {name:"", phone:""}})}} 
                                    className="p-2 bg-red-50 text-red-500 rounded-xl transition-all active:scale-90"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>

                            <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-[1.8rem] border border-slate-100/50">
                                <div className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center text-slate-400 shadow-sm"><User size={18}/></div>
                                <div className="flex-1">
                                    <label className="text-[9px] font-black text-slate-400 uppercase italic">Relation / Name</label>
                                    <input 
                                        type="text" 
                                        placeholder="e.g. Father / Friend"
                                        className="w-full bg-transparent text-sm font-bold outline-none text-slate-800 placeholder:text-slate-300"
                                        value={formData.emergencyContact.name}
                                        onChange={(e) => setFormData({...formData, emergencyContact: {...formData.emergencyContact, name: e.target.value}})}
                                    />
                                </div>
                            </div>

                            <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-[1.8rem] border border-slate-100/50">
                                <div className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center text-slate-400 shadow-sm"><Phone size={18}/></div>
                                <div className="flex-1">
                                    <label className="text-[9px] font-black text-slate-400 uppercase italic">Mobile Number</label>
                                    <input 
                                        type="tel" 
                                        placeholder="10 Digit Number"
                                        className="w-full bg-transparent text-sm font-bold outline-none text-slate-800 placeholder:text-slate-300"
                                        value={formData.emergencyContact.phone}
                                        onChange={(e) => setFormData({...formData, emergencyContact: {...formData.emergencyContact, phone: e.target.value}})}
                                    />
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>

        <div className="text-center pt-8">
            <p className="text-[9px] text-slate-300 font-bold uppercase tracking-[0.4em]">Captain Safety Protocol v4.1 Build</p>
        </div>

      </div>
    </div>
  );
};

export default DriverProfiles;