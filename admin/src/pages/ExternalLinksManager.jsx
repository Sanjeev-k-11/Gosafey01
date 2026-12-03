import React, { useState, useEffect, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../context/AppContext';
import { 
  Plus, Trash2, Edit2, Globe, Link as LinkIcon, 
  Upload, X, ExternalLink, Loader2, CheckCircle2 
} from 'lucide-react';
import toast from 'react-hot-toast';

const ExternalLinksManager = () => {
  const { authAxios } = useContext(AppContext);
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLink, setEditingLink] = useState(null); // null = adding, object = editing
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({ name: '', url: '', logo: null });
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    fetchLinks();
  }, []);

  const fetchLinks = async () => {
    try {
      const res = await authAxios.get('/admin/info');
      setLinks(res.data.data.externalLinks || []);
    } catch (e) {
      toast.error("Failed to fetch links");
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData({ ...formData, logo: file });
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.url) return toast.error("Please fill all fields");

    const data = new FormData();
    data.append('name', formData.name);
    data.append('url', formData.url);
    if (formData.logo) data.append('logo', formData.logo);

    setIsSubmitting(true);
    try {
      if (editingLink) {
        // Update Logic
        const res = await authAxios.put(`/admin/update/${editingLink._id}`, data);
        setLinks(res.data.data);
        toast.success("Link updated successfully");
      } else {
        // Add Logic
        const res = await authAxios.post('/admin/add', data);
        setLinks(res.data.data);
        toast.success("New link deployed");
      }
      closeModal();
    } catch (err) {
      toast.error(err.response?.data?.message || "Operation failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this link permanently?")) return;
    try {
      const res = await authAxios.delete(`/admin/links/delete/${id}`);
      setLinks(res.data.data);
      toast.success("Link removed");
    } catch (err) {
      toast.error("Delete failed");
    }
  };

  const openModal = (link = null) => {
    if (link) {
      setEditingLink(link);
      setFormData({ name: link.name, url: link.url, logo: null });
      setPreview(link.logo);
    } else {
      setEditingLink(null);
      setFormData({ name: '', url: '', logo: null });
      setPreview(null);
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingLink(null);
    setFormData({ name: '', url: '', logo: null });
    setPreview(null);
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <Loader2 className="animate-spin text-emerald-500" size={40} />
    </div>
  );

  return (
    <div className="p-6 md:p-10 bg-[#F8FAFC] min-h-screen">
      {/* HEADER SECTION */}
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">External Assets</h1>
          <p className="text-slate-500 font-medium mt-1 text-sm italic">Manage global links, social handles, and partner logos</p>
        </div>
        <button 
          onClick={() => openModal()}
          className="flex items-center justify-center gap-2 bg-slate-900 text-white px-6 py-3.5 rounded-2xl font-bold hover:bg-emerald-600 transition-all shadow-xl shadow-slate-200"
        >
          <Plus size={20} /> Add New Link
        </button>
      </div>

      {/* LINKS GRID */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <AnimatePresence>
          {links.map((link) => (
            <motion.div
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              key={link._id}
              className="relative group bg-white/70 backdrop-blur-md border border-white/50 p-8 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.04)] hover:shadow-[0_20px_50px_rgba(0,0,0,0.1)] transition-all overflow-hidden"
            >
              {/* Background Glow Effect */}
              <div className="absolute -top-24 -right-24 w-48 h-48 bg-emerald-500/5 blur-3xl rounded-full group-hover:bg-emerald-500/10 transition-colors"></div>

              <div className="flex justify-between items-start relative z-10">
                <div className="w-16 h-16 rounded-2xl bg-white shadow-inner flex items-center justify-center border border-slate-100 overflow-hidden p-2">
                  {link.logo ? (
                    <img src={link.logo} alt="" className="w-full h-full object-contain" />
                  ) : (
                    <Globe className="text-slate-300" size={28} />
                  )}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => openModal(link)} className="p-2 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-xl transition-colors">
                    <Edit2 size={18} />
                  </button>
                  <button onClick={() => handleDelete(link._id)} className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors">
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              <div className="mt-6 relative z-10">
                <h3 className="text-xl font-black text-slate-900 mb-1">{link.name}</h3>
                <div className="flex items-center gap-2 text-slate-400 mb-6">
                  <LinkIcon size={14} />
                  <span className="text-xs font-bold truncate tracking-tight">{link.url}</span>
                </div>
                
                <a 
                  href={link.url} target="_blank" rel="noreferrer"
                  className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600 hover:text-emerald-700 transition-colors"
                >
                  Visit Link <ExternalLink size={12} />
                </a>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* NO DATA STATE */}
      {links.length === 0 && (
        <div className="text-center py-20">
          <div className="bg-slate-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
            <LinkIcon className="text-slate-300" size={32} />
          </div>
          <p className="text-slate-400 font-bold">No active links found. Start by adding one.</p>
        </div>
      )}

      {/* MODAL OVERLAY */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={closeModal}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            ></motion.div>
            
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white/90 backdrop-blur-xl w-full max-w-lg rounded-[3rem] shadow-2xl overflow-hidden border border-white"
            >
              <div className="p-10">
                <div className="flex justify-between items-center mb-8">
                  <h2 className="text-2xl font-black text-slate-900">
                    {editingLink ? "Edit Asset" : "Deploy Link"}
                  </h2>
                  <button onClick={closeModal} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                    <X size={24} />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Name Input */}
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Asset Name</label>
                    <input 
                      type="text" required
                      className="w-full mt-2 px-6 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-emerald-500 font-bold text-slate-800"
                      placeholder="e.g. Official Website"
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                    />
                  </div>

                  {/* URL Input */}
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Redirect URL</label>
                    <input 
                      type="url" required
                      className="w-full mt-2 px-6 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-emerald-500 font-bold text-slate-800"
                      placeholder="https://example.com"
                      value={formData.url}
                      onChange={(e) => setFormData({...formData, url: e.target.value})}
                    />
                  </div>

                  {/* Logo Upload */}
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Brand Logo</label>
                    <div className="mt-2 flex items-center gap-4">
                      <div className="w-20 h-20 rounded-2xl bg-slate-100 border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden">
                        {preview ? (
                          <img src={preview} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <Upload className="text-slate-300" size={24} />
                        )}
                      </div>
                      <label className="flex-1">
                        <div className="bg-white border border-slate-200 py-3 px-4 rounded-xl text-center cursor-pointer hover:border-emerald-500 transition-colors">
                          <span className="text-xs font-black text-slate-600 uppercase tracking-wider">Choose File</span>
                        </div>
                        <input type="file" hidden onChange={handleFileChange} accept="image/*" />
                      </label>
                    </div>
                  </div>

                  <button 
                    disabled={isSubmitting}
                    type="submit"
                    className="w-full py-5 bg-slate-900 text-white rounded-[2rem] font-black text-sm uppercase tracking-[0.2em] shadow-xl shadow-slate-200 hover:bg-emerald-600 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <Loader2 className="animate-spin" size={20} />
                    ) : (
                      <><CheckCircle2 size={20} /> {editingLink ? "Apply Changes" : "Confirm Deployment"}</>
                    )}
                  </button>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ExternalLinksManager;