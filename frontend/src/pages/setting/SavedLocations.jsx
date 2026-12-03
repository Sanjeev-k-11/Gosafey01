import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../../context/AppContext';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Home, Briefcase, Heart, MapPin, Plus, 
  Trash2, ChevronLeft, Loader2, Search, X, Navigation
} from 'lucide-react';
import toast from 'react-hot-toast';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;

const SavedLocations = () => {
  const { authAxios, isAuthLoading } = useContext(AppContext);
  
  // States
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [btnLoading, setBtnLoading] = useState(false);
  
  // Modal Form State
  const [newLoc, setNewLoc] = useState({ 
    type: 'other', 
    label: '', 
    address: '', 
    coords: { latitude: 0, longitude: 0 } 
  });

  // 1. FETCH ALL SAVED LOCATIONS (GET /user/saved-locations)
  const fetchLocations = async () => {
    try {
      const res = await authAxios.get('/user/saved-locations');
      if (res.data.success) {
        setLocations(res.data.data);
      }
    } catch (err) {
      toast.error("Failed to load locations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthLoading) fetchLocations();
  }, [isAuthLoading]);

  // 2. ADD/UPDATE LOCATION (POST /user/saved-location)
  const handleSaveLocation = async () => {
    if (!newLoc.address) return toast.error("Please enter an address");
    if (newLoc.type === 'other' && !newLoc.label) return toast.error("Please give it a name (e.g. Gym)");

    setBtnLoading(true);
    try {
      // Simulate/Fetch Geocoding from Mapbox for the coordinates
      const geoRes = await fetch(`https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(newLoc.address)}.json?access_token=${MAPBOX_TOKEN}&limit=1`);
      const geoData = await geoRes.json();
      
      const coords = geoData.features?.[0]?.center;
      if (!coords || coords.length < 2) {
        toast.error("Address coordinates not found");
        setBtnLoading(false);
        return;
      }
      const payload = {
        ...newLoc,
        coords: { longitude: coords[0], latitude: coords[1] }
      };

      const res = await authAxios.post('/user/saved-location', payload);
      if (res.data.success) {
        toast.success(`${newLoc.type.toUpperCase()} saved!`);
        fetchLocations(); // Refresh list
        setShowAddModal(false);
        setNewLoc({ type: 'other', label: '', address: '', coords: { latitude: 0, longitude: 0 } });
      }
    } catch (err) {
      toast.error("Error saving location");
    } finally {
      setBtnLoading(false);
    }
  };

  // 3. DELETE LOCATION (DELETE /user/saved-location/:id)
  const handleDelete = async (id) => {
    const tid = toast.loading("Removing...");
    try {
      const res = await authAxios.delete(`/user/saved-location/${id}`);
      if (res.data.success) {
        setLocations(prev => prev.filter(l => l._id !== id));
        toast.success("Location removed", { id: tid });
      }
    } catch (err) {
      toast.error("Delete failed", { id: tid });
    }
  };

  if (loading) return (
    <div className="h-screen bg-white flex flex-col items-center justify-center gap-4">
      <Loader2 className="animate-spin text-amber-500" size={32} />
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Syncing Addresses...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-slate-900 pb-32 font-sans">
      <div className="max-w-xl mx-auto p-6 space-y-8">
        
        {/* HEADER */}
        <header className="flex items-center gap-4 pt-8">
          <button onClick={() => window.history.back()} className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100 active:scale-90 transition-all">
            <ChevronLeft size={20}/>
          </button>
          <div>
            <h1 className="text-3xl font-black italic uppercase tracking-tighter text-slate-900">Saved Places</h1>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Quick access for faster booking</p>
          </div>
        </header>

        {/* --- SECTION 1: QUICK SLOTS (HOME / WORK) --- */}
        <div className="grid grid-cols-2 gap-4">
            <QuickSlot 
                icon={Home} 
                label="Home" 
                data={locations.find(l => l.type === 'home')} 
                onAdd={() => { setNewLoc({ ...newLoc, type: 'home', label: 'Home' }); setShowAddModal(true); }}
                onDelete={handleDelete}
            />
            <QuickSlot 
                icon={Briefcase} 
                label="Work" 
                data={locations.find(l => l.type === 'work')} 
                onAdd={() => { setNewLoc({ ...newLoc, type: 'work', label: 'Work' }); setShowAddModal(true); }}
                onDelete={handleDelete}
            />
        </div>

        {/* --- SECTION 2: FAVORITE PLACES (OTHER) --- */}
        <section className="space-y-4 pt-4">
            <div className="flex justify-between items-center px-4">
                <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Other Favorites</h2>
                <button 
                  onClick={() => { setNewLoc({ ...newLoc, type: 'other', label: '' }); setShowAddModal(true); }}
                  className="bg-amber-500 text-white p-2 rounded-xl shadow-lg shadow-amber-200 active:scale-90 transition-all"
                >
                  <Plus size={18}/>
                </button>
            </div>

            <div className="bg-white rounded-[2.8rem] shadow-[0_20px_50px_rgba(0,0,0,0.02)] border border-slate-100 overflow-hidden divide-y divide-slate-50">
                {locations.filter(l => l.type === 'other').length === 0 ? (
                    <div className="p-16 text-center">
                        <Heart className="mx-auto text-slate-100 mb-2" size={32} />
                        <p className="text-[10px] text-slate-300 font-black uppercase">No favorites yet</p>
                    </div>
                ) : (
                    locations.filter(l => l.type === 'other').map((loc) => (
                        <div key={loc._id} className="p-6 flex items-center justify-between group hover:bg-slate-50 transition-colors">
                            <div className="flex items-center gap-5">
                                <div className="p-4 bg-slate-50 text-slate-400 rounded-2xl group-hover:bg-amber-50 group-hover:text-amber-500 transition-all">
                                    <Heart size={20} />
                                </div>
                                <div className="max-w-[200px]">
                                    <p className="text-sm font-black text-slate-800 uppercase tracking-tight">{loc.label}</p>
                                    <p className="text-[10px] text-slate-400 font-medium truncate mt-0.5">{loc.address}</p>
                                </div>
                            </div>
                            <button 
                                onClick={() => { if(window.confirm("Delete?")) handleDelete(loc._id)}} 
                                className="p-2 text-slate-200 hover:text-red-500 transition-colors"
                            >
                                <Trash2 size={18}/>
                            </button>
                        </div>
                    ))
                )}
            </div>
        </section>

      </div>

      {/* --- ADD LOCATION MODAL --- */}
      <AnimatePresence>
        {showAddModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowAddModal(false)} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
                <motion.div 
                    initial={{ scale: 0.9, opacity: 0, y: 20 }} 
                    animate={{ scale: 1, opacity: 1, y: 0 }} 
                    exit={{ scale: 0.9, opacity: 0, y: 20 }} 
                    className="bg-white w-full max-w-md rounded-[3rem] p-10 relative z-10 shadow-2xl overflow-hidden"
                >
                    <div className="flex justify-between items-center mb-8">
                        <h3 className="text-xl font-black uppercase tracking-tight text-slate-900">Add {newLoc.type}</h3>
                        <button onClick={() => setShowAddModal(false)} className="p-2 bg-slate-100 rounded-full text-slate-400"><X size={18}/></button>
                    </div>

                    <div className="space-y-6">
                        {newLoc.type === 'other' && (
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-2 block">Name this place</label>
                                <input 
                                    placeholder="e.g. Gym, Library, Park" 
                                    className="w-full bg-slate-50 border-none rounded-2xl p-5 font-bold text-sm focus:ring-2 focus:ring-amber-400 outline-none transition-all"
                                    value={newLoc.label}
                                    onChange={e => setNewLoc({...newLoc, label: e.target.value})}
                                />
                            </div>
                        )}
                        <div>
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-2 block">Full Address</label>
                            <div className="relative">
                                <Search className="absolute left-5 top-5 text-slate-300" size={20} />
                                <textarea 
                                    placeholder="Search or enter address..." 
                                    className="w-full bg-slate-50 border-none rounded-2xl p-5 pl-14 font-bold text-xs h-32 focus:ring-2 focus:ring-amber-400 outline-none transition-all resize-none"
                                    value={newLoc.address}
                                    onChange={e => setNewLoc({...newLoc, address: e.target.value})}
                                />
                            </div>
                        </div>
                        
                        <button 
                            disabled={btnLoading}
                            onClick={handleSaveLocation}
                            className="w-full bg-slate-900 text-amber-400 py-6 rounded-[2rem] font-black uppercase text-xs tracking-[0.2em] shadow-2xl flex justify-center items-center gap-3 active:scale-95 transition-all"
                        >
                            {btnLoading ? <Loader2 className="animate-spin" /> : <><Navigation size={18}/> Save Location</>}
                        </button>
                    </div>
                </motion.div>
            </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// HELPER: QUICK SLOT COMPONENT (For Home & Work)
const QuickSlot = ({ icon: Icon, label, data, onAdd, onDelete }) => (
    <div className="bg-white p-8 rounded-[3rem] shadow-[0_20px_50px_rgba(0,0,0,0.02)] border border-slate-100 flex flex-col items-center text-center gap-4 relative group">
        <div className={`p-5 rounded-[2rem] transition-all shadow-lg ${data ? 'bg-amber-400 text-white shadow-amber-100' : 'bg-slate-50 text-slate-300 shadow-transparent'}`}>
            <Icon size={28} />
        </div>
        <div className="space-y-1 w-full">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
            {data ? (
                <>
                    <p className="text-xs font-black text-slate-800 truncate w-full px-2">{data.address.split(',')[0]}</p>
                    <button 
                        onClick={() => {if(window.confirm("Delete?")) onDelete(data._id)}} 
                        className="absolute top-5 right-5 text-slate-200 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all active:scale-90"
                    >
                        <Trash2 size={16}/>
                    </button>
                </>
            ) : (
                <button onClick={onAdd} className="text-[10px] font-black text-amber-500 uppercase mt-2 hover:underline tracking-widest">+ Setup</button>
            )}
        </div>
    </div>
);

export default SavedLocations;