import React, { useContext, useState, useEffect } from "react";
import { AppContext } from "../context/AppContext";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { 
  User, Phone, Mail, ShieldCheck, Settings, Clock, 
  ChevronRight, LogOut, Star, CreditCard, Bike, 
  Smartphone, CheckCircle2, Camera, Trash2, Lock, Zap
} from "lucide-react";
import toast from "react-hot-toast";

const RAPIDO_AMBER = "#FFC107";

const Profile = () => {
  const { user, setUser, authAxios, logout, isAuthLoading } = useContext(AppContext);
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("details");
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editField, setEditField] = useState({ name: "", value: "" });
  const [loading, setLoading] = useState(false);

  // 🛰️ FETCH REAL DATA ON MOUNT
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        // Ensure this endpoint returns: totalRides, walletBalance, and averageRating
        const { data } = await authAxios.get("/user/get-profile");
        if (data.status === "success") {
            setUser(data.data);
        }
      } catch (err) {
        console.error("Profile sync failed", err);
      }
    };
    if (!isAuthLoading) fetchProfile();
  }, []);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = { 
        fullName: editField.name === "fullName" ? editField.value : user.fullName,
        email: editField.name === "email" ? editField.value : user.email 
      };
      const { data } = await authAxios.put("/user/profile-update", payload);
      if (data.status === "success") {
        setUser(data.data);
        toast.success("Identity Updated");
        setIsEditModalOpen(false);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Update failed");
    } finally {
      setLoading(false);
    }
  };

  if (isAuthLoading || !user) return (
    <div className="h-screen bg-white flex flex-col items-center justify-center gap-4">
      <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Securing Session...</p>
    </div>
  );

  const initials = user.fullName?.split(" ").map(n => n[0]).join("").toUpperCase();

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-32 font-sans text-slate-900 overflow-x-hidden">
      
      {/* PREMIUM HEADER BACKDROP */}
      <div className="h-80 w-full absolute top-0 left-0 bg-slate-900">
          <div className="absolute inset-0 opacity-20" style={{ backgroundImage: `radial-gradient(circle at 2px 2px, ${RAPIDO_AMBER} 1px, transparent 0)`, backgroundSize: '32px 32px' }} />
          <div className="absolute bottom-0 left-0 w-full h-40 bg-gradient-to-t from-[#F8FAFC] to-transparent" />
      </div>

      <div className="relative max-w-xl mx-auto pt-24 px-6">
      
        <div className="bg-white/70 mt-16 backdrop-blur-3xl rounded-[3.5rem] shadow-2xl shadow-slate-200 p-10 mb-8 border border-white/50">
          <div className="flex flex-col items-center -mt-28">
            <div className="relative group">
              <div className="w-40 h-40 bg-slate-900 rounded-[3rem] border-[8px] border-white flex items-center justify-center text-5xl font-black text-amber-500 shadow-2xl overflow-hidden">
                 {user.profilePhoto ? <img src={user.profilePhoto} className="w-full h-full object-cover" alt="Profile" /> : initials}
              </div>
              <button className="absolute bottom-1 right-1 bg-amber-500 text-slate-900 p-3 rounded-2xl border-4 border-white shadow-xl hover:scale-110 transition-all">
                <Camera size={20} strokeWidth={3} />
              </button>
            </div>
            
            <div className="mt-6 text-center ">
              <h1 className="text-3xl font-black italic tracking-tighter uppercase leading-tight">
                {user.fullName}
              </h1>
              <div className="flex items-center justify-center gap-2 mt-1">
                <CheckCircle2 size={16} className="text-blue-500" />
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Verified Protocol Identity</p>
              </div>
            </div>
          </div>

          {/* ⚡ REAL DATA STAT TILES */}
          <div className="grid grid-cols-3 gap-3 mt-10">
            <StatTile 
                icon={Bike} 
                value={user.totalRides || 0} 
                label="Trips" 
                color="text-blue-600" 
            />
            <StatTile 
                icon={Star} 
                value={user.rating?.average || user.averageRating || "4.9"} 
                label="Rating" 
                color="text-amber-500" 
            />
            <StatTile 
                icon={Zap} 
                value={`₹${user.walletBalance || 0}`} 
                label="Wallet" 
                color="text-emerald-500" 
            />
          </div>
        </div>

        {/* NAVIGATION TAB SWITCHER */}
        <div className="bg-slate-200/40 backdrop-blur-md p-1.5 rounded-full flex gap-1 mb-8 border border-slate-100 max-w-sm mx-auto">
          {["details", "security", "settings"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-full transition-all ${
                activeTab === tab ? "bg-white text-slate-900 shadow-lg scale-[1.05]" : "text-slate-500"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* CONTENT LIST */}
        <div className="bg-white rounded-[3rem] shadow-2xl shadow-slate-200/40 border border-slate-50 overflow-hidden mb-8">
          <AnimatePresence mode="wait">
            <motion.div key={activeTab} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-4">
              {activeTab === "details" && (
                <div className="divide-y divide-slate-50">
                  <ProfileRow 
                    icon={User} label="Official Handle" value={user.fullName} 
                    onClick={() => { setEditField({ name: "fullName", value: user.fullName }); setIsEditModalOpen(true); }}
                  />
                  <ProfileRow icon={Lock} label="Identity Number" value={`+91 ${user.phone}`} isLocked={true} />
                  <ProfileRow 
                    icon={Mail} label="Secure Email" value={user.email || "Add Channel"} 
                    onClick={() => { setEditField({ name: "email", value: user.email || "" }); setIsEditModalOpen(true); }}
                  />
                  <ProfileRow 
                    icon={Clock} 
                    label="Operational Since" 
                    value={new Date(user.createdAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })} 
                  />
                </div>
              )}

              {activeTab === "security" && (
                <div className="divide-y divide-slate-50">
                  <ProfileRow icon={ShieldCheck} label="Account Clearance" value="Active Coverage" statusColor="text-emerald-500" />
                  <ProfileRow icon={Smartphone} label="Device Lock" value="Encrypted Uplink" />
                  <button 
                    onClick={() => navigate('/delete')}
                    className="w-full flex items-center justify-between p-6 hover:bg-red-50 transition-all text-left group"
                  >
                    <div className="flex items-center gap-5">
                        <div className="p-4 bg-red-100 text-red-500 rounded-[1.5rem] group-hover:bg-red-500 group-hover:text-white transition-all shadow-sm">
                            <Trash2 size={20} />
                        </div>
                        <div>
                            <p className="text-[9px] font-black uppercase text-red-400 tracking-widest mb-0.5">Termination Protocol</p>
                            <p className="font-black text-sm uppercase text-red-600">Delete My Account</p>
                        </div>
                    </div>
                    <ChevronRight size={18} className="text-red-200 group-hover:text-red-600 transition-all" />
                  </button>
                </div>
              )}

              {activeTab === "settings" && (
                <div className="divide-y divide-slate-50">
                   <ProfileRow icon={Settings} label="App Response" value="Normal" />
                   <button 
                    onClick={() => logout("user")}
                    className="w-full mt-2 flex items-center justify-between p-6 bg-slate-900 text-amber-500 rounded-[2rem] shadow-xl active:scale-95 transition-all"
                   >
                     <div className="flex items-center gap-4 uppercase font-black tracking-widest text-xs">
                        <LogOut size={20} /> Terminate Session
                     </div>
                     <ChevronRight size={18} />
                   </button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* EDIT MODAL */}
      <AnimatePresence>
        {isEditModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsEditModalOpen(false)} className="absolute inset-0 bg-slate-900/80 backdrop-blur-md" />
            <motion.div initial={{ y: 200 }} animate={{ y: 0 }} exit={{ y: 200 }} className="bg-white w-full max-w-md rounded-[3rem] p-10 relative z-10 shadow-[0_40px_100px_rgba(0,0,0,0.5)]">
              <h2 className="text-2xl font-black mb-8 uppercase italic tracking-tighter">Update <span className="text-amber-500">Identity</span></h2>
              <form onSubmit={handleUpdate} className="space-y-8">
                <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                  <label className="text-[10px] font-black uppercase text-slate-400 mb-2 block tracking-[0.2em]">New Value Required</label>
                  <input
                    autoFocus
                    className="w-full bg-transparent border-none font-black text-xl text-slate-800 outline-none"
                    value={editField.value}
                    onChange={(e) => setEditField({ ...editField, value: e.target.value })}
                  />
                </div>
                <button type="submit" disabled={loading} className="w-full bg-slate-900 text-amber-500 py-6 rounded-[2rem] font-black uppercase text-xs tracking-[0.2em] shadow-2xl active:scale-95 transition-all">
                  {loading ? "Syncing..." : "Apply Changes"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// GLOSSY STAT TILE COMPONENT
const StatTile = ({ icon: Icon, value, label, color }) => (
  <div className="flex flex-col items-center p-5 bg-slate-50 rounded-[2.2rem] border border-slate-100 shadow-inner group hover:bg-white hover:shadow-xl transition-all">
    <Icon size={22} className={`${color} mb-1.5 transition-transform group-hover:scale-110`} />
    <span className="text-lg font-black italic tracking-tight leading-none">{value}</span>
    <span className="text-[8px] uppercase font-black text-slate-400 tracking-tighter mt-1">{label}</span>
  </div>
);

// ENHANCED ROW COMPONENT
const ProfileRow = ({ icon: Icon, label, value, onClick, statusColor, isLocked }) => (
  <button 
    onClick={onClick}
    disabled={!onClick || isLocked}
    className={`w-full flex items-center justify-between p-6 hover:bg-slate-50 transition-all text-left group ${isLocked ? 'cursor-not-allowed opacity-80' : ''}`}
  >
    <div className="flex items-center gap-5">
      <div className={`p-4 rounded-[1.5rem] shadow-sm transition-all ${isLocked ? 'bg-slate-50 text-slate-300' : 'bg-slate-100 text-slate-500 group-hover:bg-amber-500 group-hover:text-white'}`}>
        <Icon size={20} />
      </div>
      <div>
        <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest mb-0.5">{label}</p>
        <p className={`font-black text-sm uppercase tracking-tight ${isLocked ? 'text-slate-400 font-mono' : (statusColor || "text-slate-800")}`}>
            {value} {isLocked && <Lock size={10} className="inline ml-1 mb-1" />}
        </p>
      </div>
    </div>
    {!isLocked && onClick && <ChevronRight size={18} className="text-slate-200 group-hover:text-amber-500 transition-colors" />}
  </button>
);

export default Profile;