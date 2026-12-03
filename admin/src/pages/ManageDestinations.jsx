import React, { useState, useEffect, useContext } from "react";
import { AppContext } from "../context/AppContext";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Plus, Edit2, Trash2, X, MapPin, 
  Image as ImageIcon, Save, Loader2, 
  Search, Upload, Globe, Crosshair, Target
} from "lucide-react";
import toast from "react-hot-toast";

// Mapbox Token for Geocoding
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;

const ManageDestinations = () => {
  const { authAxios } = useContext(AppContext);
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  // Form States
  const [formData, setFormData] = useState({
    name: "", address: "", city: "", lng: "", lat: ""
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  // 1. Fetch Coordinates from Address (Auto-fill Logic)
  const fetchCoordinates = async () => {
    if (!formData.address || formData.address.length < 5) {
      return toast.error("Please enter a detailed address first", { icon: '📍' });
    }

    setLoading(true);
    try {
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(formData.address)}.json?access_token=${MAPBOX_TOKEN}&limit=1`
      );
      const data = await response.json();

      if (data.features && data.features.length > 0) {
        const [lng, lat] = data.features[0].center;
        
        // Context se city nikalne ki koshish (Agar available ho)
        const cityContext = data.features[0].context?.find(c => c.id.startsWith('place'))?.text || "";

        setFormData(prev => ({
          ...prev,
          lng: lng.toFixed(6),
          lat: lat.toFixed(6),
          city: prev.city || cityContext 
        }));
        toast.success("Location coordinates locked!");
      } else {
        toast.error("Could not find this address on map.");
      }
    } catch (error) {
      toast.error("Geocoding failed");
    } finally {
      setLoading(false);
    }
  };

  // 2. Fetch Destinations
  const fetchPlaces = async () => {
    try {
      const res = await authAxios.get("/ride/famous-places-admin");
      if (res.data.success) setPlaces(res.data.places);
    } catch (e) {
      toast.error("Failed to load destinations");
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => { fetchPlaces(); }, []);

  // 3. Handle File & Preview
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  // 4. Save/Update Destination
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const data = new FormData();
    data.append("name", formData.name);
    data.append("address", formData.address);
    data.append("city", formData.city);
    data.append("lng", formData.lng);
    data.append("lat", formData.lat);
    if (selectedFile) data.append("image", selectedFile);

    try {
      const config = { headers: { "Content-Type": "multipart/form-data" } };
      
      if (editingId) {
        await authAxios.put(`/ride/famous-places/${editingId}`, data, config);
        toast.success("Destination updated");
      } else {
        if (!selectedFile) throw new Error("Image is mandatory for new places");
        await authAxios.post("/ride/famous-places", data, config);
        toast.success("Destination published live!");
      }

      resetForm();
      fetchPlaces();
    } catch (e) {
      toast.error(e.response?.data?.message || e.message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setShowModal(false);
    setEditingId(null);
    setFormData({ name: "", address: "", city: "", lng: "", lat: "" });
    setSelectedFile(null);
    setPreviewUrl(null);
  };

  const handleEdit = (place) => {
    setFormData({
      name: place.name,
      address: place.address,
      city: place.city,
      lng: place.location.coordinates[0],
      lat: place.location.coordinates[1]
    });
    setPreviewUrl(place.imageUrl);
    setEditingId(place._id);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Permanent Delete? This cannot be undone.")) return;
    try {
      await authAxios.delete(`/ride/famous-places/${id}`);
      toast.success("Removed from platform");
      fetchPlaces();
    } catch (e) {
      toast.error("Delete failed");
    }
  };

  const filteredPlaces = places.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.city.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#020617] text-white p-4 md:p-10 font-sans selection:bg-orange-500/30">
      
      {/* HEADER */}
      <div className="max-w-7xl mx-auto mb-12 flex flex-col md:flex-row md:items-end justify-between gap-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-orange-600 rounded-lg"><Globe size={24} /></div>
            <span className="text-orange-500 text-xs font-black uppercase tracking-[0.4em]">Map Intelligence</span>
          </div>
          <h1 className="text-5xl font-black uppercase italic tracking-tighter">Famous <span className="text-slate-500">Spots</span></h1>
        </motion.div>

        <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
          <div className="relative group flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-orange-500 transition-colors" size={20} />
            <input 
              type="text" 
              placeholder="Search destinations..." 
              className="bg-slate-900 border border-slate-800 rounded-2xl py-4 pl-12 pr-4 text-sm focus:outline-none focus:border-orange-500 transition-all w-full sm:w-80 shadow-inner"
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <motion.button 
            whileHover={{ scale: 1.02, backgroundColor: '#f97316' }} whileTap={{ scale: 0.98 }}
            onClick={() => { resetForm(); setShowModal(true); }}
            className="bg-orange-600 text-white px-10 py-4 rounded-2xl font-black text-xs uppercase flex items-center justify-center gap-3 transition-all shadow-2xl shadow-orange-900/40"
          >
            <Plus size={20} strokeWidth={3} /> Add New Point
          </motion.button>
        </div>
      </div>

      {/* GRID VIEW */}
      {fetching ? (
        <div className="flex flex-col justify-center items-center h-80 gap-4">
          <Loader2 className="animate-spin text-orange-500" size={40} />
          <p className="text-slate-500 font-black uppercase text-[10px] tracking-widest">Loading Satellite Data...</p>
        </div>
      ) : (
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          {filteredPlaces.map((place) => (
            <motion.div 
              layout key={place._id}
              initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
              className="bg-slate-900/40 border border-slate-800 rounded-[2.5rem] overflow-hidden group hover:border-orange-500/50 transition-all shadow-xl"
            >
              <div className="relative h-56 w-full">
                <img src={place.imageUrl} alt={place.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-transparent to-transparent opacity-80" />
                <div className="absolute top-5 right-5 flex gap-2">
                  <button onClick={() => handleEdit(place)} className="p-3 bg-white/10 backdrop-blur-2xl border border-white/10 rounded-2xl text-white hover:bg-white hover:text-black transition-all shadow-xl"><Edit2 size={16}/></button>
                  <button onClick={() => handleDelete(place._id)} className="p-3 bg-rose-500/10 backdrop-blur-2xl border border-rose-500/20 rounded-2xl text-rose-500 hover:bg-rose-500 hover:text-white transition-all shadow-xl"><Trash2 size={16}/></button>
                </div>
                <div className="absolute bottom-5 left-6 flex items-center gap-2">
                   <div className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                   <span className="text-[10px] font-black text-white uppercase tracking-widest">{place.city}</span>
                </div>
              </div>
              
              <div className="p-7">
                <h3 className="font-black text-2xl uppercase italic tracking-tighter mb-2 line-clamp-1">{place.name}</h3>
                <p className="text-slate-500 text-[11px] font-bold uppercase leading-relaxed line-clamp-2 h-9 mb-6">{place.address}</p>
                <div className="pt-5 border-t border-slate-800/50 flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-[8px] font-black text-slate-600 uppercase">Coordinates</span>
                    <span className="text-[10px] font-black text-orange-500 tracking-tighter italic">{place.location.coordinates[1].toFixed(4)}N, {place.location.coordinates[0].toFixed(4)}E</span>
                  </div>
                  <Target size={20} className="text-slate-800" />
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* MODAL FORM */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/95 backdrop-blur-xl" onClick={resetForm} />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-[3.5rem] p-8 md:p-12 shadow-3xl max-h-[90vh] overflow-y-auto no-scrollbar"
            >
              <div className="flex items-center justify-between mb-12">
                <div>
                  <h2 className="text-4xl font-black uppercase italic tracking-tighter">{editingId ? "Update" : "New"} Location</h2>
                  <p className="text-orange-500 text-[9px] font-black uppercase tracking-[0.4em] mt-2">Precision Targeting System</p>
                </div>
                <button onClick={resetForm} className="p-4 bg-slate-800 rounded-3xl text-slate-500 hover:text-white transition-all"><X size={24}/></button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-8">
                {/* Image Section */}
                <div className="group relative h-52 rounded-[2.5rem] border-2 border-dashed border-slate-800 hover:border-orange-500/50 overflow-hidden transition-all bg-slate-900/50">
                  <input type="file" accept="image/*" onChange={handleFileChange} className="absolute inset-0 opacity-0 z-20 cursor-pointer" />
                  {previewUrl ? (
                    <img src={previewUrl} className="w-full h-full object-cover" alt="Preview" />
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full gap-4">
                      <div className="p-5 bg-slate-800 rounded-[1.5rem] text-slate-500 group-hover:text-orange-500 transition-colors"><Upload size={30} /></div>
                      <span className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Select Visual Asset</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2">
                    <label className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-3 block">Place Identity (Name)</label>
                    <input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-5 text-sm focus:border-orange-500 outline-none transition-all" placeholder="E.g. Gateway of India" />
                  </div>

                  <div className="md:col-span-2">
                    <div className="flex justify-between items-center mb-3">
                      <label className="text-[10px] font-black text-slate-600 uppercase tracking-widest block">Geographical Address</label>
                      <button type="button" onClick={fetchCoordinates} className="text-[10px] font-black text-orange-500 uppercase flex items-center gap-2 hover:scale-105 transition-transform bg-orange-500/10 px-3 py-1.5 rounded-full">
                        <Crosshair size={14} /> Auto-Detect GPS
                      </button>
                    </div>
                    <textarea required value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-5 text-sm focus:border-orange-500 outline-none h-28 resize-none transition-all leading-relaxed" placeholder="Type detailed address and click Auto-Detect..." />
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-3 block">City Sector</label>
                    <input required value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-5 text-sm focus:border-orange-500 outline-none" placeholder="Mumbai" />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-3 block">Longitude</label>
                      <input required type="number" step="any" value={formData.lng} onChange={e => setFormData({...formData, lng: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-5 text-sm focus:border-orange-500 border-dashed border-orange-500/20" placeholder="0.0000" />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-3 block">Latitude</label>
                      <input required type="number" step="any" value={formData.lat} onChange={e => setFormData({...formData, lat: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-5 text-sm focus:border-orange-500 border-dashed border-orange-500/20" placeholder="0.0000" />
                    </div>
                  </div>
                </div>

                <div className="pt-8">
                  <motion.button 
                    disabled={loading} type="submit"
                    whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                    className="w-full bg-white text-black py-6 rounded-[2rem] font-black uppercase tracking-[0.3em] text-xs shadow-3xl flex items-center justify-center gap-3 disabled:bg-slate-800 disabled:text-slate-600"
                  >
                    {loading ? <Loader2 className="animate-spin" size={20} /> : <><Save size={20} /> {editingId ? "Save Changes" : "Deploy Destination"}</>}
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ManageDestinations;