import React, { useState, useContext, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ArrowLeft, Car, Hash, Palette, 
  ShieldCheck, Info, Save, Loader2, Bike, Truck, ChevronRight 
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AppContext } from "../../context/AppContext";
import toast from "react-hot-toast";

const DriverVehicle = () => {
  const navigate = useNavigate();
  const { authAxios, driverData, setDriverData } = useContext(AppContext);
  
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    vehicleModel: "",
    vehicleColor: ""
  });

  // --- LOGIC: SYNC DATA (UNTOUCHED) ---
  useEffect(() => {
    if (driverData?.vehicle) {
      setFormData({
        vehicleModel: driverData.vehicle.model || "",
        vehicleColor: driverData.vehicle.color || ""
      });
    }
  }, [driverData]);

  // --- LOGIC: UPDATE HANDLER (UNTOUCHED) ---
  const handleUpdate = async () => {
    if (!formData.vehicleModel || !formData.vehicleColor) {
      return toast.error("Model and Color are required");
    }

    setLoading(true);
    try {
      const res = await authAxios.put("/driver/update-profile", formData);
      if (res.data.success) {
        setDriverData(res.data.driver);
        toast.success("Vehicle specs updated");
      }
    } catch (e) {
      toast.error(e.response?.data?.message || "Update Failed");
    } finally {
      setLoading(false);
    }
  };

  if (!driverData) return (
    <div className="h-screen bg-white flex items-center justify-center">
        <Loader2 className="animate-spin text-indigo-600" size={32} />
    </div>
  );

  const getVehicleIcon = () => {
    switch (driverData.vehicle?.type) {
      case "Bike": return <Bike size={48} />;
      case "Auto": return <Truck size={48} />; 
      default: return <Car size={48} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-20">
      
      {/* --- PREMIUM GLOSSY HEADER --- */}
      <header className="sticky top-0 z-50 bg-white/70 backdrop-blur-xl border-b border-slate-100 px-6 py-4">
        <div className="max-w-xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-4">
                <button onClick={() => navigate(-1)} className="p-2.5 bg-white shadow-sm border border-slate-100 rounded-2xl active:scale-90 transition-all">
                    <ArrowLeft size={20} className="text-slate-600" />
                </button>
                <h1 className="text-xl font-bold tracking-tight text-slate-800">Vehicle Info</h1>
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

        {/* --- VEHICLE VISUAL CARD --- */}
        <div className="bg-white border border-slate-100 p-8 rounded-[3rem] shadow-xl shadow-slate-200/50 flex flex-col items-center relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 blur-[50px] rounded-full -mr-16 -mt-16" />
            
            <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="w-28 h-28 bg-indigo-50 rounded-[2.5rem] flex items-center justify-center text-indigo-600 mb-6 border border-indigo-100 shadow-inner group-hover:scale-105 transition-transform duration-500"
            >
                {getVehicleIcon()}
            </motion.div>

            <div className="text-center relative z-10">
                <div className="bg-slate-50 px-4 py-1.5 rounded-full border border-slate-200 inline-block mb-3">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{driverData.vehicle?.type} Category</p>
                </div>
                <h2 className="text-4xl font-black tracking-tighter text-slate-800 italic uppercase">
                    {driverData.vehicle?.plateNumber}
                </h2>
            </div>
        </div>

        {/* --- EDITABLE SPECIFICATIONS --- */}
        <div className="space-y-4">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest px-4 italic">Specifications</h3>
            
            <div className="bg-white border border-slate-100 rounded-[2.5rem] p-4 shadow-sm space-y-2">
                
                {/* Model Input */}
                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-[1.8rem] border border-slate-100 focus-within:bg-white focus-within:ring-2 ring-indigo-500/10 transition-all">
                    <div className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center text-slate-400 shadow-sm">
                        <Car size={18}/>
                    </div>
                    <div className="flex-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-tight">Model Name</label>
                        <input 
                            type="text" 
                            className="w-full bg-transparent text-sm font-bold outline-none text-slate-800 placeholder:text-slate-300"
                            placeholder="e.g. Toyota Prius"
                            value={formData.vehicleModel}
                            onChange={(e) => setFormData({...formData, vehicleModel: e.target.value})}
                        />
                    </div>
                </div>

                {/* Color Input */}
                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-[1.8rem] border border-slate-100 focus-within:bg-white focus-within:ring-2 ring-indigo-500/10 transition-all">
                    <div className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center text-slate-400 shadow-sm">
                        <Palette size={18}/>
                    </div>
                    <div className="flex-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-tight">Exterior Color</label>
                        <input 
                            type="text" 
                            className="w-full bg-transparent text-sm font-bold outline-none text-slate-800 placeholder:text-slate-300"
                            placeholder="e.g. Pearl White"
                            value={formData.vehicleColor}
                            onChange={(e) => setFormData({...formData, vehicleColor: e.target.value})}
                        />
                    </div>
                </div>
                 
            </div>
        </div>

        {/* --- READ ONLY / OFFICIAL DETAILS --- */}
        <div className="space-y-4">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest px-4 italic">Registered Identity</h3>
            
            <div className="bg-white border border-slate-100 rounded-[2.5rem] p-6 shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 border border-emerald-100 shadow-sm">
                        <Hash size={20}/>
                    </div>
                    <div>
                        <p className="text-[9px] font-black text-slate-400 uppercase">License Plate</p>
                        <p className="text-lg font-black text-slate-800 uppercase tracking-tight italic">{driverData.vehicle?.plateNumber}</p>
                    </div>
                </div>
                <div className="flex flex-col items-center">
                    <ShieldCheck size={24} className="text-emerald-500" />
                    <span className="text-[8px] font-black text-emerald-600 uppercase mt-1">Verified</span>
                </div>
            </div>
            
            <div className="bg-indigo-50/50 rounded-[2rem] p-5 flex items-start gap-3 border border-indigo-100/50">
                <Info size={16} className="text-indigo-400 mt-0.5 shrink-0" />
                <p className="text-[10px] font-bold text-indigo-900/60 uppercase leading-relaxed">
                    Vehicle Type and Plate Number are locked for security. To update these, please open a support ticket under "Documents".
                </p>
            </div>
        </div>

        {/* --- FOOTER BUILD TAG --- */}
        <div className="text-center pt-8">
            <p className="text-[9px] text-slate-300 font-bold uppercase tracking-[0.4em]">Fleet Management Protocol v2.0</p>
        </div>

      </div>
    </div>
  );
};

export default DriverVehicle;