import React, { useState, useEffect, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../context/AppContext';
import toast from 'react-hot-toast';
import { MapPin, Navigation, Bike, Car, Info, ShieldCheck, ArrowRight, Loader2, CheckCircle2 } from 'lucide-react';

const UserBookRide = () => {
  const { authAxios } = useContext(AppContext);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [rideData, setRideData] = useState(null);

  // Form State
  const [booking, setBooking] = useState({
    pickup: { address: '', coords: [0, 0] },
    drop: { address: '', coords: [0, 0] },
    city: 'Mumbai',
    areaName: 'Andheri',
    distanceKm: 5.2, // This would normally come from a Map API
    durationMin: 15
  });

  const [selectedVehicle, setSelectedVehicle] = useState('Bike');
  const [estimate, setEstimate] = useState(null);

  // 1. Fetch Estimate when vehicle or location changes
  const getEstimate = async (vType) => {
    setSelectedVehicle(vType);
    try {
      const { data } = await authAxios.post('/driver/estimate', {
        ...booking,
        vehicleType: vType
      });
      if (data.success) setEstimate(data.estimation);
    } catch (err) {
      toast.error("Pricing not available for this route");
    }
  };

  // 2. Confirm Booking
  const handleConfirmBooking = async () => {
    setLoading(true);
    try {
      const { data } = await authAxios.post('/ride/book', {
        ...booking,
        vehicleType: selectedVehicle
      });
      if (data.success) {
        setRideData(data.ride);
        setStep(3); // Success Screen
        toast.success("Ride Requested!");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Booking failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white p-4 md:p-8 font-sans">
      <div className="max-w-2xl mx-auto">
        
        {/* STEP 1: ADDRESS ENTRY */}
        {step === 1 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <h1 className="text-4xl font-black tracking-tighter">Where to, <span className="text-amber-500">Captain?</span></h1>
            
            <div className="bg-[#111] border border-gray-800 rounded-[2.5rem] p-6 space-y-4 shadow-2xl">
              <div className="relative">
                <MapPin className="absolute left-5 top-5 text-emerald-500" size={20} />
                <input 
                  placeholder="Enter Pickup Location" 
                  className="w-full bg-black/40 border border-gray-800 rounded-2xl py-5 pl-14 pr-6 outline-none focus:border-emerald-500 transition-all font-bold"
                  onChange={(e) => setBooking({...booking, pickup: { ...booking.pickup, address: e.target.value }})}
                />
              </div>
              <div className="relative">
                <Navigation className="absolute left-5 top-5 text-amber-500" size={20} />
                <input 
                  placeholder="Enter Drop Location" 
                  className="w-full bg-black/40 border border-gray-800 rounded-2xl py-5 pl-14 pr-6 outline-none focus:border-amber-500 transition-all font-bold"
                  onChange={(e) => setBooking({...booking, drop: { ...booking.drop, address: e.target.value }})}
                />
              </div>
              <button 
                onClick={() => { getEstimate('Bike'); setStep(2); }}
                className="w-full bg-white text-black py-5 rounded-2xl font-black uppercase tracking-widest hover:bg-gray-200 transition-all"
              >
                Find Rides
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 2: VEHICLE SELECTION & FARE */}
        {step === 2 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <button onClick={() => setStep(1)} className="text-gray-500 font-bold flex items-center gap-2">← Back</button>
            <h2 className="text-2xl font-black">Select your <span className="text-amber-500">Ride</span></h2>

            <div className="grid grid-cols-1 gap-4">
              <VehicleCard 
                type="Bike" icon={Bike} price={estimate?.totalFare} 
                active={selectedVehicle === 'Bike'} 
                onClick={() => getEstimate('Bike')} 
              />
              <VehicleCard 
                type="Auto" icon={Bike} price={estimate?.totalFare + 40} // Mock price increase for UI
                active={selectedVehicle === 'Auto'} 
                onClick={() => getEstimate('Auto')} 
              />
              <VehicleCard 
                type="Cab" icon={Car} price={estimate?.totalFare + 120} 
                active={selectedVehicle === 'Cab'} 
                onClick={() => getEstimate('Cab')} 
              />
            </div>

            {estimate && (
              <div className="bg-amber-500/10 border border-amber-500/20 p-6 rounded-[2rem] space-y-3">
                <div className="flex justify-between text-xs font-black uppercase tracking-widest text-gray-400">
                  <span>Base & Distance</span>
                  <span>₹{estimate.breakdown.base + estimate.breakdown.distanceCharge}</span>
                </div>
                <div className="flex justify-between text-xs font-black uppercase tracking-widest text-blue-400">
                  <span>Applied Discount</span>
                  <span>-₹{estimate.breakdown.discount}</span>
                </div>
                <div className="h-px bg-gray-800 my-2" />
                <div className="flex justify-between items-center">
                   <span className="text-sm font-bold">Total Amount (Inc. Tax)</span>
                   <span className="text-3xl font-black text-white tracking-tighter">₹{estimate.totalFare}</span>
                </div>
              </div>
            )}

            <button 
              disabled={loading}
              onClick={handleConfirmBooking}
              className="w-full bg-amber-500 text-black py-6 rounded-[2rem] font-black uppercase tracking-[0.2em] shadow-xl shadow-amber-500/20 flex items-center justify-center gap-3"
            >
              {loading ? <Loader2 className="animate-spin" /> : <ShieldCheck />}
              {loading ? "Booking..." : "Confirm Booking"}
            </button>
          </motion.div>
        )}

        {/* STEP 3: BOOKING SUCCESS & OTP */}
        {step === 3 && (
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center py-10">
            <div className="w-24 h-24 bg-emerald-500/10 border border-emerald-500/20 rounded-[2.5rem] flex items-center justify-center mx-auto mb-6">
               <CheckCircle2 className="text-emerald-500" size={48} />
            </div>
            <h1 className="text-3xl font-black mb-2">Ride Confirmed!</h1>
            <p className="text-gray-500 mb-10">Finding a nearby Captain for you...</p>

            <div className="bg-[#111] border border-gray-800 rounded-[2.5rem] p-8 max-w-sm mx-auto shadow-2xl">
               <p className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-500 mb-2">Share with Captain only</p>
               <div className="text-6xl font-black text-amber-500 tracking-[0.2em] mb-4">{rideData?.otp}</div>
               <div className="flex items-center justify-center gap-2 text-sm text-gray-400 font-bold">
                 <ShieldCheck size={16} className="text-emerald-500" /> Secure OTP Verification
               </div>
            </div>

            <button 
              onClick={() => window.location.href = '/'}
              className="mt-10 text-gray-500 font-bold uppercase tracking-widest text-xs hover:text-white"
            >
              Cancel Request
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
};

// Helper Components
const VehicleCard = ({ type, icon: Icon, price, active, onClick }) => (
  <div 
    onClick={onClick}
    className={`p-6 rounded-3xl border transition-all cursor-pointer flex items-center justify-between ${active ? 'bg-amber-500 border-amber-500 shadow-xl' : 'bg-[#111] border-gray-800 hover:border-gray-600'}`}
  >
    <div className="flex items-center gap-4">
      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${active ? 'bg-black text-amber-500' : 'bg-gray-900 text-gray-400'}`}>
        <Icon size={28} />
      </div>
      <div>
        <h3 className={`font-black uppercase tracking-tight ${active ? 'text-black' : 'text-white'}`}>{type}</h3>
        <p className={`text-[10px] font-bold uppercase ${active ? 'text-black/60' : 'text-gray-500'}`}>Nearby • 2 Mins</p>
      </div>
    </div>
    <div className={`text-xl font-black ${active ? 'text-black' : 'text-white'}`}>₹{price || '--'}</div>
  </div>
);

export default UserBookRide;