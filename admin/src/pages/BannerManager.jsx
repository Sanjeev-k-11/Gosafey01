import React, { useState, useContext, useEffect, useMemo } from "react";
import { AppContext } from "../context/AppContext";
import { motion, AnimatePresence, LayoutGroup } from "framer-motion";
import { 
  Upload, Trash2, Power, PowerOff, Image as ImageIcon, 
  Loader2, Plus, LayoutGrid, AlertCircle, X, ChevronLeft, 
  ChevronRight, Maximize2, Zap, ChevronUp, ChevronDown 
} from "lucide-react";
import toast from "react-hot-toast";

const BannerManager = () => {
  const { authAxios } = useContext(AppContext);
  
  const [banners, setBanners] = useState([]);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);

  // --- NEW STATES ---
  const [minimizedCards, setMinimizedCards] = useState({}); // Tracks which card IDs are minimized
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedImage, setSelectedImage] = useState(null);
  const itemsPerPage = 20;

  useEffect(() => {
    fetchBanners();
  }, []);

  const fetchBanners = async () => {
    try {
      const res = await authAxios.get(`/admin/banners`);
      if (res.data.success) setBanners(res.data.banners);
    } catch (error) {
      toast.error("Failed to load banners");
    } finally {
      setLoading(false);
    }
  };

  const toggleMinimize = (id) => {
    setMinimizedCards(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const totalPages = Math.ceil(banners.length / itemsPerPage);
  const paginatedBanners = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return banners.slice(start, start + itemsPerPage);
  }, [banners, currentPage]);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return toast.error("Please select an image");
    setUploading(true);
    const formData = new FormData();
    formData.append("image", file);
    try {
      const res = await authAxios.post("/admin/banners", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      if (res.data.success) {
        toast.success("Banner published!");
        setBanners([res.data.banner, ...banners]);
        setFile(null); setPreview(null);
      }
    } catch (error) { toast.error("Upload failed"); } 
    finally { setUploading(false); }
  };

  const toggleStatus = async (id) => {
    try {
      const res = await authAxios.put(`/admin/banners/${id}/toggle`);
      if (res.data.success) {
        setBanners(banners.map(b => b._id === id ? { ...b, isActive: !b.isActive } : b));
        toast.success("Status Synchronized");
      }
    } catch (e) { toast.error("Update failed"); }
  };

  const deleteBanner = async (id) => {
    if (!window.confirm("Purge this creative?")) return;
    try {
      const res = await authAxios.delete(`/admin/banners/${id}`);
      if (res.data.success) {
        setBanners(banners.filter(b => b._id !== id));
        toast.success("Creative Deleted");
      }
    } catch (e) { toast.error("Delete failed"); }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-6 lg:p-12 font-sans text-slate-900 selection:bg-indigo-100">
      
      {/* BACKGROUND DECOR */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-200/30 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-5%] left-[-5%] w-[30%] h-[30%] bg-emerald-200/20 blur-[100px] rounded-full" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto">
        <header className="mb-16 flex flex-col md:flex-row md:items-end justify-between gap-8">
          <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }}>
            <h1 className="text-6xl font-black italic uppercase tracking-tighter leading-none">
              Campaign <br /><span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-blue-600">Banners.</span>
            </h1>
          </motion.div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          
          {/* LEFT: UPLOAD FORM */}
          <aside className="lg:col-span-4">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white/70 backdrop-blur-3xl border border-white rounded-[3.5rem] p-10 shadow-2xl sticky top-10">
              <form onSubmit={handleUpload} className="space-y-8">
                <label className="group relative flex flex-col items-center justify-center w-full h-80 border-2 border-dashed border-slate-200 rounded-[2.5rem] cursor-pointer bg-slate-50/50 overflow-hidden">
                  {preview ? <img src={preview} className="w-full h-full object-cover" /> : <Upload className="text-indigo-500" size={32} />}
                  <input type="file" className="hidden" onChange={handleFileChange} accept="image/*" />
                </label>
                <button type="submit" disabled={uploading || !file} className="w-full bg-slate-900 text-white py-6 rounded-[1.5rem] font-black uppercase tracking-[0.3em] text-[10px] shadow-2xl hover:bg-indigo-600 transition-all">
                  {uploading ? <Loader2 className="animate-spin" /> : "Publish Creative"}
                </button>
              </form>
            </motion.div>
          </aside>

          {/* RIGHT: BANNERS GRID */}
          <main className="lg:col-span-8">
            <LayoutGroup>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <AnimatePresence mode="popLayout">
                  {paginatedBanners.map((banner) => {
                    const isMinimized = minimizedCards[banner._id];

                    return (
                      <motion.div 
                        layout
                        key={banner._id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="group bg-white rounded-[2.5rem] p-5 border border-white shadow-xl hover:shadow-2xl transition-all relative overflow-hidden"
                      >
                        {/* ANIMATED IMAGE SECTION (Hides when minimized) */}
                        <AnimatePresence>
                          {!isMinimized && (
                            <motion.div 
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 280, opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="rounded-[1.8rem] overflow-hidden mb-6 relative bg-slate-100"
                            >
                              <img src={banner.imageUrl} className="w-full h-full object-cover" alt="Campaign" />
                              <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-[2px] flex items-center justify-center">
                                <button onClick={() => setSelectedImage(banner.imageUrl)} className="p-4 bg-white/20 backdrop-blur-md border border-white/30 rounded-2xl text-white hover:bg-white hover:text-indigo-600 transition-all">
                                  <Maximize2 size={20} />
                                </button>
                              </div>
                              <div className={`absolute top-4 right-4 px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${banner.isActive ? 'bg-emerald-500 text-white' : 'bg-white text-slate-400'}`}>
                                {banner.isActive ? 'Active' : 'Paused'}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* CONTROLS SECTION */}
                        <div className="flex items-center justify-between px-2">
                          <div>
                            <span className="text-[8px] font-black text-slate-300 uppercase block">Creative ID</span>
                            <span className="text-xs font-black text-slate-900 italic">#{banner._id.slice(-6).toUpperCase()}</span>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            {/* MINIMIZE / EXPAND TOGGLE */}
                            <button 
                              onClick={() => toggleMinimize(banner._id)}
                              className="p-3 bg-slate-50 text-slate-400 rounded-xl hover:bg-slate-200 transition-all"
                              title={isMinimized ? "Expand" : "Minimize"}
                            >
                              {isMinimized ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
                            </button>

                            <button onClick={() => toggleStatus(banner._id)} className={`p-3 rounded-xl transition-all ${banner.isActive ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
                              {banner.isActive ? <PowerOff size={18} /> : <Power size={18} />}
                            </button>
                            
                            <button onClick={() => deleteBanner(banner._id)} className="p-3 bg-rose-50 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all">
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </LayoutGroup>
          </main>
        </div>
      </div>

      {/* LIGHTBOX MODAL */}
      <AnimatePresence>
        {selectedImage && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] flex items-center justify-center p-10 md:p-20">
            <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-2xl" onClick={() => setSelectedImage(null)} />
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="relative max-w-5xl w-full bg-white/10 backdrop-blur-3xl p-4 rounded-[3rem] border border-white/20">
              <button onClick={() => setSelectedImage(null)} className="absolute -top-4 -right-4 w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-xl z-10"><X size={24} /></button>
              <img src={selectedImage} className="w-full h-auto rounded-[2rem] shadow-2xl" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default BannerManager;