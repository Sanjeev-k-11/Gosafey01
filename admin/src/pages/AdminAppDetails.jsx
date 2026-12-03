import React, { useContext, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Save, Plus, Trash2, Users, Rocket, Cpu, 
  Loader2, Camera, Globe, Mail, Phone, 
  Zap, Terminal, ShieldCheck, Target, Info,
  Share2, HardDrive
} from 'lucide-react';
import { AppContext } from '../context/AppContext';
import toast from 'react-hot-toast';

const AdminAppDetails = () => {
  const { authAxios } = useContext(AppContext);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  // 1. COMPREHENSIVE STATE
  const [formData, setFormData] = useState({
    description: "",
    vision: "",
    mission: "",
    version: "1.0.0",
    supportEmail: "",
    contact: "",
    overviewImage: "",
    highlights: ["99.9% Uptime", "Global Mesh Network"], 
    founders: [
      { name: "", role: "", bio: "", image: "" },
      { name: "", role: "", bio: "", image: "" }
    ],
    features: [{ label: "", subLabel: "" }] 
  });

  const [images, setImages] = useState({ f0: null, f1: null, overview: null });

  // 2. FETCH CORE DATA
  useEffect(() => {
    const fetchInfo = async () => {
      try {
        const { data } = await authAxios.get('/admin/info');
        if (data.success && data.data) {
          setFormData(prev => ({ ...prev, ...data.data }));
        }
      } catch (err) {
        console.error("System Fetch Error");
      } finally {
        setFetching(false);
      }
    };
    fetchInfo();
  }, [authAxios]);

  // --- DYNAMIC LIST HANDLERS ---
  const handleHighlightChange = (index, value) => {
    const updated = [...formData.highlights];
    updated[index] = value;
    setFormData({ ...formData, highlights: updated });
  };

  const handleFeatureChange = (index, field, value) => {
    const updated = [...formData.features];
    updated[index][field] = value;
    setFormData({ ...formData, features: updated });
  };

  const handleFounderChange = (index, field, value) => {
    const updated = [...formData.founders];
    updated[index][field] = value;
    setFormData({ ...formData, founders: updated });
  };

  // --- SUBMIT WITH MULTI-IMAGE SUPPORT ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const data = new FormData();

    ['description', 'vision', 'mission', 'version', 'supportEmail', 'contact', 'overviewImage'].forEach(k => data.append(k, formData[k]));
    data.append('founders', JSON.stringify(formData.founders));
    data.append('features', JSON.stringify(formData.features));
    data.append('highlights', JSON.stringify(formData.highlights));
    
    if (images.f0) data.append('founder_0_img', images.f0);
    if (images.f1) data.append('founder_1_img', images.f1);
    if (images.overview) data.append('overview_img', images.overview);

    try {
      const res = await authAxios.post('/admin/update', data);
      if (res.data.success) {
        toast.success("Intelligence Deployed Successfully!");
        setFormData(res.data.data);
        setImages({ f0: null, f1: null, overview: null });
      }
    } catch (err) {
      toast.error("Deployment Failed: Check Console");
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return (
    <div className="h-screen bg-white flex flex-col items-center justify-center">
      <Loader2 className="animate-spin text-amber-500 mb-4" size={40} />
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Syncing Core Logic...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAFAFB] pb-20 font-sans selection:bg-amber-100">
      
      {/* PREMIUM HEADER */}
      <div className="bg-slate-900 text-white pt-16 pb-32 px-6 lg:px-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-amber-500">
              <Terminal size={18} />
              <span className="text-[11px] font-black uppercase tracking-[0.4em]">Intelligence Command</span>
            </div>
            <h1 className="text-5xl font-black tracking-tighter italic">App <span className="text-amber-500">Core Architecture</span></h1>
          </div>
          <motion.button 
            whileTap={{ scale: 0.95 }}
            onClick={handleSubmit} 
            disabled={loading} 
            className="group bg-amber-500 hover:bg-white text-slate-900 px-12 py-5 rounded-[2rem] font-black uppercase text-xs flex items-center gap-4 transition-all shadow-2xl shadow-amber-500/30"
          >
            {loading ? <Loader2 className="animate-spin" /> : <Save size={22} />} 
            Deploy Global Update
          </motion.button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 lg:px-10 -mt-20 grid grid-cols-1 lg:grid-cols-3 gap-10">
        
        {/* LEFT COLUMN: PRIMARY ARCHITECTURE */}
        <div className="lg:col-span-2 space-y-10">
          
          {/* VISUAL CORE (HERO IMAGE) */}
          <section className="bg-white rounded-[3.5rem] p-1 shadow-sm border border-slate-100 overflow-hidden group">
            <div className="relative h-[450px] bg-slate-100 rounded-[3.4rem] overflow-hidden">
               <img 
                 src={images.overview ? URL.createObjectURL(images.overview) : (formData.overviewImage || "https://via.placeholder.com/800")} 
                 className="w-full h-full object-cover rounded-[3.4rem]"
               />
               <div className="absolute bottom-10 left-10 bg-slate-900/90 backdrop-blur-md text-white p-10 rounded-[3rem] border border-white/10 shadow-2xl max-w-sm">
                  <Cpu size={32} className="text-amber-500 mb-2" />
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Main Infrastructure</p>
                  <h4 className="text-2xl font-black italic">Visual Identity</h4>
               </div>
               <label className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer">
                  <div className="bg-white p-6 rounded-full text-slate-900 shadow-2xl animate-bounce"><Camera size={32} /></div>
                  <input type="file" hidden onChange={e => setImages({...images, overview: e.target.files[0]})} />
               </label>
            </div>
          </section>

          {/* DESCRIPTION & STRATEGY */}
          <section className="bg-white rounded-[3rem] p-10 shadow-sm border border-slate-100 space-y-10">
            <div className="flex items-center gap-3">
              <Info size={20} className="text-amber-500" />
              <h2 className="text-sm font-black uppercase tracking-widest">Description & Strategy</h2>
            </div>
            <textarea 
              placeholder="Enter comprehensive app intelligence description..."
              className="w-full p-8 bg-slate-50 rounded-[2.5rem] outline-none font-medium text-slate-600 min-h-[180px] border-2 border-transparent focus:border-amber-200 transition-all text-sm leading-relaxed"
              value={formData.description}
              onChange={e => setFormData({...formData, description: e.target.value})}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
               <div className="space-y-3">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-4 flex items-center gap-2"><Target size={12}/> Platform Vision</label>
                  <textarea placeholder="Long term vision..." className="w-full p-5 bg-slate-50 rounded-3xl outline-none text-xs min-h-[120px]" value={formData.vision} onChange={e => setFormData({...formData, vision: e.target.value})} />
               </div>
               <div className="space-y-3">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-4 flex items-center gap-2"><Zap size={12}/> Platform Mission</label>
                  <textarea placeholder="Daily mission objective..." className="w-full p-5 bg-slate-50 rounded-3xl outline-none text-xs min-h-[120px]" value={formData.mission} onChange={e => setFormData({...formData, mission: e.target.value})} />
               </div>
            </div>
          </section>

          {/* DYNAMIC NETWORKING PROTOCOLS */}
          <section className="bg-white rounded-[3.5rem] p-12 border border-slate-100 shadow-sm space-y-8">
            <div className="flex justify-between items-center">
              <h2 className="text-sm font-black uppercase tracking-widest flex items-center gap-3"><Globe size={20} className="text-blue-500"/> Logic Protocols</h2>
              <button onClick={() => setFormData({...formData, features: [...formData.features, {label: "", subLabel: ""}]})} className="p-3 bg-blue-50 text-blue-600 rounded-2xl hover:bg-blue-600 hover:text-white transition-all"><Plus size={20}/></button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {formData.features.map((f, i) => (
                <div key={i} className="relative group bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                  <button onClick={() => setFormData({...formData, features: formData.features.filter((_, idx) => idx !== i)})} className="absolute -top-2 -right-2 p-2 bg-red-500 text-white rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 size={14}/></button>
                  <input placeholder="Feature Title" className="w-full bg-transparent font-black text-xs uppercase outline-none mb-2" value={f.label} onChange={e => handleFeatureChange(i, 'label', e.target.value)} />
                  <input placeholder="Networking Sub-label" className="w-full bg-transparent text-[10px] font-bold text-slate-400 outline-none" value={f.subLabel} onChange={e => handleFeatureChange(i, 'subLabel', e.target.value)} />
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: VISIONARIES & CONFIG */}
        <div className="space-y-10">
          
          {/* DYNAMIC HIGHLIGHTS */}
          <section className="bg-white rounded-[3rem] p-10 border border-slate-100 shadow-sm space-y-6">
            <div className="flex justify-between items-center">
               <h2 className="text-xs font-black uppercase tracking-widest flex items-center gap-2"><ShieldCheck size={18} className="text-emerald-500"/> Highlights</h2>
               <button onClick={() => setFormData({...formData, highlights: [...formData.highlights, ""]})} className="p-2 bg-emerald-50 text-emerald-600 rounded-xl"><Plus size={16}/></button>
            </div>
            <div className="space-y-3">
               {formData.highlights.map((h, i) => (
                 <div key={i} className="flex gap-2 items-center bg-slate-50 p-3 rounded-2xl group">
                    <input className="flex-grow bg-transparent text-[10px] font-black uppercase outline-none" value={h} onChange={e => handleHighlightChange(i, e.target.value)} />
                    <button onClick={() => setFormData({...formData, highlights: formData.highlights.filter((_, idx) => idx !== i)})} className="text-red-300 hover:text-red-500 opacity-0 group-hover:opacity-100"><Trash2 size={12}/></button>
                 </div>
               ))}
            </div>
          </section>

          {/* FOUNDERS MANAGEMENT */}
          <div className="space-y-6">
            <h3 className="text-[11px] font-black uppercase tracking-[0.4em] text-slate-400 px-6 italic">Visionaries</h3>
            {formData.founders.map((f, i) => (
              <div key={i} className="bg-white rounded-[3rem] p-8 border border-slate-100 shadow-sm space-y-6">
                <div className="relative w-28 h-28 mx-auto">
                   <img src={images[`f${i}`] ? URL.createObjectURL(images[`f${i}`]) : (f.image || "https://via.placeholder.com/150")} className="w-full h-full object-cover rounded-[2rem] border-4 border-slate-50 shadow-inner" />
                   <label className="absolute -bottom-2 -right-2 p-3 bg-slate-900 text-amber-500 rounded-2xl cursor-pointer shadow-xl hover:scale-110 transition-transform"><Camera size={16}/><input type="file" hidden onChange={e => setImages({...images, [`f${i}`]: e.target.files[0]})} /></label>
                </div>
                <div className="space-y-3">
                  <input placeholder="Full Name" className="w-full p-4 bg-slate-50 rounded-2xl font-black text-xs outline-none" value={f.name} onChange={e => handleFounderChange(i, 'name', e.target.value)} />
                  <input placeholder="Role" className="w-full p-4 bg-slate-50 rounded-2xl font-bold text-[10px] text-slate-400 outline-none" value={f.role} onChange={e => handleFounderChange(i, 'role', e.target.value)} />
                  <textarea placeholder="Bio" className="w-full p-4 bg-slate-50 rounded-2xl text-[10px] min-h-[80px]" value={f.bio} onChange={e => handleFounderChange(i, 'bio', e.target.value)} />
                </div>
              </div>
            ))}
          </div>

          {/* SYSTEM CONFIG */}
          <div className="bg-white rounded-[3rem] p-10 border border-slate-100 shadow-sm space-y-8">
            <h2 className="text-xs font-black uppercase tracking-widest flex items-center gap-2"><HardDrive size={18} className="text-slate-400"/> System Info</h2>
            <div className="space-y-4">
               <div className="relative"><Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} /><input placeholder="Email" className="w-full pl-12 pr-4 py-4 bg-slate-50 rounded-2xl text-[10px] font-bold" value={formData.supportEmail} onChange={e => setFormData({...formData, supportEmail: e.target.value})} /></div>
               <div className="relative"><Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} /><input placeholder="Contact" className="w-full pl-12 pr-4 py-4 bg-slate-50 rounded-2xl text-[10px] font-bold" value={formData.contact} onChange={e => setFormData({...formData, contact: e.target.value})} /></div>
               <div className="relative"><Rocket className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} /><input placeholder="Version" className="w-full pl-12 pr-4 py-4 bg-slate-50 rounded-2xl text-[10px] font-bold" value={formData.version} onChange={e => setFormData({...formData, version: e.target.value})} /></div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default AdminAppDetails;