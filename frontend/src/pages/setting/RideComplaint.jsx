import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../../context/AppContext';
import { ChevronLeft, Car, CheckCircle2, ChevronRight, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

const RideComplaint = () => {
  const { authAxios } = useContext(AppContext);
  const [rides, setRides] = useState([]);
  const [selectedRide, setSelectedRide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ category: 'Driver Behavior', description: '' });

  useEffect(() => {
    const fetchRides = async () => {
      try {
        const res = await authAxios.get('/ride/my-historys');
        // Filter only completed or cancelled rides for complaints
        setRides(res.data.rides || []);
      } catch (e) { toast.error("Failed to load history"); }
      finally { setLoading(false); }
    };
    fetchRides();
  }, []);

  const submitComplaint = async () => {
    if (!form.description) return toast.error("Please describe the issue");
    setSubmitting(true);
    try {
      await authAxios.post('/support/ticket', {
        ...form,
        rideId: selectedRide._id,
        subject: `Complaint: Ride to ${selectedRide.drop.address.split(',')[0]}`
      });
      toast.success("Complaint filed successfully");
      window.history.back();
    } catch (e) { toast.error("Failed to file complaint"); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-slate-900 pb-32 font-sans">
      <div className="max-w-xl mx-auto p-6 space-y-8">
        <header className="flex items-center gap-4 pt-8">
          <button onClick={() => window.history.back()} className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100"><ChevronLeft size={20}/></button>
          <h1 className="text-2xl font-black italic uppercase">Ride Issue</h1>
        </header>

        {!selectedRide ? (
          <section className="space-y-4">
            <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Select the ride</h2>
            <div className="bg-white rounded-[2.8rem] shadow-sm border border-slate-100 overflow-hidden divide-y divide-slate-50">
              {rides.map((ride) => (
                <div key={ride._id} onClick={() => setSelectedRide(ride)} className="p-6 flex justify-between items-center cursor-pointer hover:bg-slate-50">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-slate-100 text-slate-500 rounded-xl"><Car size={20}/></div>
                    <div>
                      <p className="text-xs font-black text-slate-800 uppercase">{ride.drop.address.split(',')[0]}</p>
                      <p className="text-[10px] text-slate-400 font-bold">{new Date(ride.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <ChevronRight size={18} className="text-slate-200" />
                </div>
              ))}
            </div>
          </section>
        ) : (
          <div className="space-y-6">
            <div className="bg-amber-50 border border-amber-100 p-6 rounded-[2rem] flex justify-between items-center">
                <p className="text-xs font-black text-amber-700 uppercase">Selected Ride: {selectedRide._id.slice(-6)}</p>
                <button onClick={() => setSelectedRide(null)} className="text-[10px] font-black text-amber-600 underline">Change</button>
            </div>
            
            <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-6">
                <div>
                   <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">What went wrong?</label>
                   <select className="w-full bg-slate-50 border-none rounded-2xl p-5 font-bold text-sm" onChange={(e) => setForm({...form, category: e.target.value})}>
                      <option>Driver Behavior</option>
                      <option>Overcharged</option>
                      <option>Route Issue</option>
                      <option>Late Arrival</option>
                   </select>
                </div>
                <textarea 
                  placeholder="Describe your experience..." 
                  className="w-full bg-slate-50 border-none rounded-2xl p-5 font-bold text-xs h-40 outline-none"
                  onChange={(e) => setForm({...form, description: e.target.value})}
                />
                <button onClick={submitComplaint} disabled={submitting} className="w-full bg-red-500 text-white py-5 rounded-[2rem] font-black uppercase text-xs tracking-widest shadow-xl flex items-center justify-center gap-2">
                   <AlertTriangle size={18} /> {submitting ? "Processing..." : "File Complaint"}
                </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RideComplaint;