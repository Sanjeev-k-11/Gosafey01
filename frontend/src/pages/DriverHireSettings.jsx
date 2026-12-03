import React, { useState, useContext, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  ArrowLeft, Landmark, Clock, Calendar, 
  MapPin, DollarSign, Save, Loader2, 
  Car, Info, CheckCircle2, Handshake, Coins 
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AppContext } from "../context/AppContext";
import toast from "react-hot-toast";

const DriverHireSettings = () => {
  const navigate = useNavigate();
  const { authAxios, driverData, setDriverData } = useContext(AppContext);
  
  const [loading, setLoading] = useState(false);
  const daysArray = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  const [form, setForm] = useState({
    pricePerWeek: "",
    tripPrice: "", // <--- Added Negotiated Trip Price
    operationalArea: "",
    workingHoursStart: "06:00 AM",
    workingHoursEnd: "06:00 PM",
    workingDays: ["M", "T", "W", "T", "F"],
    targetTripsCycle: 50,
    model: ""
  });

  useEffect(() => {
    if (driverData) {
      setForm({
        pricePerWeek: driverData.privateHireDetails?.pricePerWeek || "",
        tripPrice: driverData.privateHireDetails?.tripPrice || "", // Load existing trip price
        operationalArea: driverData.privateHireDetails?.operationalArea || "",
        workingHoursStart: driverData.privateHireDetails?.workingHours?.start || "06:00 AM",
        workingHoursEnd: driverData.privateHireDetails?.workingHours?.end || "06:00 PM",
        workingDays: driverData.privateHireDetails?.workingDays || ["M", "T", "W", "T", "F"],
        targetTripsCycle: driverData.privateHireDetails?.targetTripsCycle || 50,
        model: driverData.vehicle?.model || ""
      });
    }
  }, [driverData]);

  const toggleDay = (day) => {
    setForm(prev => ({
      ...prev,
      workingDays: prev.workingDays.includes(day) 
        ? prev.workingDays.filter(d => d !== day) 
        : [...prev.workingDays, day]
    }));
  };

  const handleUpdate = async () => {
    if (!form.tripPrice || !form.operationalArea) {
      return toast.error("Negotiated Trip Price and Area are required");
    }

    setLoading(true);
    try {
      const payload = {
        pricePerWeek: Number(form.pricePerWeek),
        tripPrice: Number(form.tripPrice), // Send to backend
        operationalArea: form.operationalArea,
        workingHours: { start: form.workingHoursStart, end: form.workingHoursEnd },
        workingDays: form.workingDays,
        targetTripsCycle: Number(form.targetTripsCycle),
        model: form.model
      };

      const { data } = await authAxios.put("/driver/update-xl-profile", payload);
      
      if (data.success) {
        setDriverData(data.driver);
        toast.success("Negotiated Profile is now Live!");
        navigate(-1);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans pb-20 selection:bg-indigo-500/30">
      
      <header className="p-6 flex items-center justify-between sticky top-0 bg-black/60 backdrop-blur-xl z-20 border-b border-white/5">
        <div className="flex items-center gap-4">
            <button onClick={() => navigate(-1)} className="p-2 bg-white/5 border border-white/10 rounded-xl active:scale-90 transition-all">
                <ArrowLeft size={20} />
            </button>
            <h1 className="text-xl font-black italic uppercase tracking-tighter">Private <span className="text-indigo-500">Hire Hub</span></h1>
        </div>
      </header>

      <div className="max-w-xl mx-auto p-4 space-y-6 mt-4">

        {/* NEGOTIATION INFO CARD */}
        <div className="bg-emerald-500/10 border border-emerald-500/20 p-6 rounded-[2.5rem] relative overflow-hidden">
            <div className="relative z-10">
                <h3 className="text-lg font-black italic uppercase tracking-tight flex items-center gap-2 text-emerald-400">
                    <Handshake size={20} /> Direct Agreement Mode
                </h3>
                <p className="text-[10px] text-gray-400 font-bold uppercase mt-2 leading-relaxed">
                    Aapne aur owner ne jo price fix kiya hai, wahi yaha enter karein. Ye price customer ko card par dikhega.
                </p>
            </div>
        </div>

        <div className="bg-white/5 border border-white/10 backdrop-blur-3xl rounded-[3rem] p-8 space-y-8 shadow-2xl">
            
            {/* PRICING SECTION */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <label className="text-[10px] font-black text-emerald-500 uppercase tracking-widest ml-4 italic flex items-center gap-2">
                       <Coins size={12}/> Fixed Trip Price (Agreed)
                    </label>
                    <div className="flex items-center gap-3 bg-black/40 p-4 rounded-2xl border border-emerald-500/20 focus-within:border-emerald-500 transition-all shadow-[0_0_15px_rgba(16,185,129,0.05)]">
                        <DollarSign size={18} className="text-emerald-500" />
                        <input 
                            type="number" 
                            className="bg-transparent outline-none font-black text-sm flex-1 text-emerald-400" 
                            placeholder="Enter Agreed Price"
                            value={form.tripPrice}
                            onChange={(e) => setForm({...form, tripPrice: e.target.value})}
                        />
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-4 italic">Operational Area</label>
                    <div className="flex items-center gap-3 bg-black/40 p-4 rounded-2xl border border-white/5 focus-within:border-indigo-500/50 transition-all">
                        <MapPin size={18} className="text-indigo-500" />
                        <input 
                            className="bg-transparent outline-none font-bold text-sm flex-1" 
                            placeholder="e.g. Rohini, Delhi"
                            value={form.operationalArea}
                            onChange={(e) => setForm({...form, operationalArea: e.target.value})}
                        />
                    </div>
                </div>
            </div>

            {/* REFERENCE WEEKLY PRICE (Optional) */}
            <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-600 uppercase tracking-widest ml-4 italic">Weekly Reference (Optional)</label>
                <div className="flex items-center gap-3 bg-white/[0.02] p-4 rounded-2xl border border-white/5 opacity-60">
                    <Landmark size={18} className="text-gray-500" />
                    <input 
                        type="number" 
                        className="bg-transparent outline-none font-bold text-sm flex-1" 
                        placeholder="e.g. 7000"
                        value={form.pricePerWeek}
                        onChange={(e) => setForm({...form, pricePerWeek: e.target.value})}
                    />
                </div>
            </div>

            {/* DUTY HOURS */}
            <div className="space-y-3">
                <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] ml-2 italic">Duty Hours</h4>
                <div className="flex gap-4">
                    <div className="flex-1 bg-black/40 p-4 rounded-2xl border border-white/5 flex items-center justify-center gap-3">
                        <Clock size={16} className="text-gray-600" />
                        <input type="text" className="bg-transparent outline-none font-bold text-xs w-full text-center" value={form.workingHoursStart} onChange={(e) => setForm({...form, workingHoursStart: e.target.value})} />
                    </div>
                    <div className="flex-1 bg-black/40 p-4 rounded-2xl border border-white/5 flex items-center justify-center gap-3">
                        <input type="text" className="bg-transparent outline-none font-bold text-xs w-full text-center" value={form.workingHoursEnd} onChange={(e) => setForm({...form, workingHoursEnd: e.target.value})} />
                        <Clock size={16} className="text-gray-600" />
                    </div>
                </div>
            </div>

            {/* DAY SELECTOR */}
            <div className="space-y-4">
                <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] ml-2 italic">Availability Days</h4>
                <div className="flex justify-between gap-2">
                    {daysArray.map((day, idx) => (
                        <button
                            key={idx}
                            onClick={() => toggleDay(day)}
                            className={`w-10 h-10 rounded-xl font-black text-[10px] border transition-all duration-300
                            ${form.workingDays.includes(day) 
                                ? 'bg-orange-500 border-orange-400 text-white shadow-[0_0_15px_rgba(249,115,22,0.3)]' 
                                : 'bg-black/40 border-white/5 text-gray-600'}`}
                        >
                            {day}
                        </button>
                    ))}
                </div>
            </div>

            <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleUpdate}
                disabled={loading}
                className="w-full py-5 bg-indigo-600 rounded-[2rem] font-black uppercase italic tracking-tighter flex items-center justify-center gap-3 shadow-[0_0_30px_rgba(79,70,229,0.3)] disabled:opacity-50"
            >
                {loading ? <Loader2 className="animate-spin" /> : <><CheckCircle2 size={20} /> Confirm Agreement & Update</>}
            </motion.button>
        </div>

        <div className="bg-white/[0.02] border border-white/5 p-6 rounded-[2.5rem] flex items-start gap-4 shadow-inner">
            <Info size={24} className="text-emerald-500 shrink-0" />
            <p className="text-[9px] text-gray-500 font-medium uppercase mt-1 leading-relaxed tracking-wider">
                Ye <span className="text-emerald-500">Trip Price</span> aapke agreement ke hisaab se hai. Customer yahi price dekh kar aapko hire karega. 
            </p>
        </div>

      </div>
    </div>
  );
};

export default DriverHireSettings;