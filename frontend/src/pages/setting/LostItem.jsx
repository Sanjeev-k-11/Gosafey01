import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../../context/AppContext';
import { motion } from 'framer-motion';
import { ChevronLeft, Package, Car, Search, Send, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const LostItem = () => {
  const { authAxios } = useContext(AppContext);
  const [rides, setRides] = useState([]);
  const [selectedRide, setSelectedRide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [itemDetails, setItemDetails] = useState({ itemName: '', itemDescription: '' });

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await authAxios.get('/ride/my-historys');
        // Filter only completed rides
        setRides(res.data.rides.filter(r => r.status === 'completed'));
      } catch (err) { toast.error("Failed to load rides"); }
      finally { setLoading(false); }
    };
    fetchHistory();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRide || !itemDetails.itemName) return toast.error("Please fill required fields");
    
    setSubmitting(true);
    try {
      const res = await authAxios.post('/support/lost-item', {
        rideId: selectedRide._id,
        ...itemDetails
      });
      if (res.data.success) {
        toast.success("Item reported. Support will contact you.");
        window.history.back();
      }
    } catch (err) { toast.error("Submission failed"); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-slate-900 pb-32 font-sans">
      <div className="max-w-xl mx-auto p-6 space-y-8">
        <header className="flex items-center gap-4 pt-8">
          <button onClick={() => window.history.back()} className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100"><ChevronLeft size={20}/></button>
          <h1 className="text-2xl font-black italic uppercase">Lost an Item?</h1>
        </header>

        {!selectedRide ? (
          <div className="space-y-4">
             <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Select Trip</h2>
             <div className="bg-white rounded-[2.8rem] shadow-sm border border-slate-100 overflow-hidden divide-y divide-slate-50">
                {rides.map(ride => (
                  <div key={ride._id} onClick={() => setSelectedRide(ride)} className="p-6 flex items-center justify-between hover:bg-slate-50 cursor-pointer transition-all group">
                     <div className="flex items-center gap-4">
                        <div className="p-3 bg-slate-50 text-slate-400 rounded-xl group-hover:bg-blue-50 group-hover:text-blue-500 transition-colors"><Car size={20}/></div>
                        <div>
                           <p className="text-xs font-black uppercase text-slate-800">{ride.drop.address.split(',')[0]}</p>
                           <p className="text-[9px] text-slate-400 font-bold">{new Date(ride.createdAt).toLocaleDateString()}</p>
                        </div>
                     </div>
                     <span className="text-[10px] font-black text-amber-500 uppercase">Select</span>
                  </div>
                ))}
             </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-blue-50 p-6 rounded-[2rem] flex justify-between items-center border border-blue-100">
               <p className="text-xs font-black text-blue-700 uppercase">Selected Trip: {selectedRide._id.slice(-6)}</p>
               <button type="button" onClick={() => setSelectedRide(null)} className="text-[10px] font-black text-blue-500 underline">Change</button>
            </div>

            <div className="bg-white p-8 rounded-[3rem] shadow-sm border border-slate-100 space-y-6">
               <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">What did you lose?</label>
                  <input 
                    placeholder="e.g. iPhone 13, Wallet, Keys" 
                    className="w-full bg-slate-50 border-none rounded-2xl p-5 font-bold text-sm outline-none focus:ring-2 focus:ring-blue-400"
                    onChange={(e) => setItemDetails({...itemDetails, itemName: e.target.value})}
                  />
               </div>
               <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Describe the item</label>
                  <textarea 
                    placeholder="Provide color, brand, or location in car..." 
                    className="w-full bg-slate-50 border-none rounded-2xl p-5 font-bold text-xs h-32 resize-none outline-none focus:ring-2 focus:ring-blue-400"
                    onChange={(e) => setItemDetails({...itemDetails, itemDescription: e.target.value})}
                  />
               </div>
            </div>

            <button 
              type="submit" 
              disabled={submitting}
              className="w-full bg-slate-900 text-blue-400 py-6 rounded-[2rem] font-black uppercase text-xs tracking-widest shadow-2xl flex justify-center items-center gap-2"
            >
               {submitting ? <Loader2 className="animate-spin" /> : <><Package size={18}/> Submit Report</>}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default LostItem;