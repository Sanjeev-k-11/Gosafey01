import React, { useState, useEffect, useContext, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../context/AppContext';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx'; // Import XLSX for Excel functionality
import { 
  MapPin, Bike, DollarSign, Clock, Zap, Percent, 
  Plus, Search, Edit3, Save, X, Settings, ShieldCheck, Download
} from 'lucide-react';

const AdminPricing = () => {
  const { authAxios } = useContext(AppContext);
  const [configs, setConfigs] = useState([]);
  const [globalSettings, setGlobalSettings] = useState({ commissionRate: 0 });
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // UPDATED: Added all missing fields from your DB schema
  const initialForm = {
    city: '', 
    areaName: '', 
    vehicleType: 'Bike',
    baseFare: 0, 
    minimumFare: 0, 
    perKmRate: 0, 
    perMinuteRate: 0,
    minimumDistanceKm: 1.5,
    cancellationFee: 20, // New field
    nightChargeMultiplier: 1.2, 
    peakHourMultiplier: 1.3,
    peakHours: { start: '18:00', end: '21:00' }, // New nested fields
    surgeMultiplier: 1, 
    maxSurgeLimit: 3,
    discountPercentage: 0, 
    maxDiscountAmount: 50, // New field
    gstPercentage: 5, 
    platformCommissionPercent: 0, 
    isActive: true
  };
  
  const [formData, setFormData] = useState(initialForm);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [configRes, globalRes] = await Promise.all([
        authAxios.get('/driver/list'),
        authAxios.get('/driver/global-settings')
      ]);
      if (configRes.data.success) setConfigs(configRes.data.configs);
      if (globalRes.data.success) {
        setGlobalSettings(globalRes.data.settings);
        setFormData(prev => ({...prev, platformCommissionPercent: globalRes.data.settings.commissionRate}));
      }
    } catch (err) {
      toast.error("Failed to fetch settings");
    } finally {
      setLoading(false);
    }
  };

  // NEW: Function to download Excel
  const downloadExcel = () => {
    if (configs.length === 0) {
      toast.error("No data available to download");
      return;
    }

    // Flattening the data for Excel (specifically handling peakHours object)
    const dataToExport = configs.map(item => ({
      City: item.city,
      Area: item.areaName,
      Vehicle: item.vehicleType,
      Base_Fare: item.baseFare,
      Min_Fare: item.minimumFare,
      Per_KM: item.perKmRate,
      Per_Min: item.perMinuteRate,
      Min_Distance: item.minimumDistanceKm,
      Cancellation_Fee: item.cancellationFee,
      Comm_Percent: item.platformCommissionPercent,
      Peak_Start: item.peakHours?.start,
      Peak_End: item.peakHours?.end,
      Max_Discount: item.maxDiscountAmount,
      Discount_Percent: item.discountPercentage,
      GST_Percent: item.gstPercentage,
      Status: item.isActive ? "Active" : "Inactive"
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "PricingRules");
    
    // Generate Buffer and Download
    XLSX.writeFile(workbook, `Pricing_Rules_${new Date().toLocaleDateString()}.xlsx`);
    toast.success("Excel file downloaded");
  };

  const handleGlobalUpdate = async () => {
    try {
      const payload = { commissionRate: Number(globalSettings.commissionRate) };
      const { data } = await authAxios.put('/driver/global-settings', payload);
      if (data.success) {
        toast.success("Global Cut & All Regional Rules Updated!");
        fetchData(); 
      }
    } catch (err) {
      toast.error("Failed to update commission");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const submissionData = {
        ...formData,
        platformCommissionPercent: Number(formData.platformCommissionPercent),
        baseFare: Number(formData.baseFare),
        minimumFare: Number(formData.minimumFare),
        perKmRate: Number(formData.perKmRate),
        perMinuteRate: Number(formData.perMinuteRate),
        cancellationFee: Number(formData.cancellationFee),
        maxDiscountAmount: Number(formData.maxDiscountAmount),
        minimumDistanceKm: Number(formData.minimumDistanceKm)
      };
      const { data } = await authAxios.post('/driver/upsert', submissionData);
      if (data.success) {
        toast.success("Pricing Rule Saved");
        fetchData();
        setShowForm(false);
        setFormData(initialForm);
      }
    } catch (err) {
      toast.error("Save failed");
    } 
  };

  const filteredConfigs = useMemo(() => {
    return configs.filter(c => 
      c.city.toLowerCase().includes(searchQuery.toLowerCase()) || 
      c.areaName.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [configs, searchQuery]);

  const currentData = filteredConfigs.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="p-6 bg-[#0a0a0a] min-h-screen text-white font-sans">
      
      {/* 1. Global Settings Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10">
        <div className="lg:col-span-2 bg-[#111] p-6 rounded-3xl border border-amber-500/20 shadow-xl">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-amber-500 rounded-2xl text-black"><Settings size={24} /></div>
            <div>
              <h2 className="text-xl font-black uppercase tracking-tighter">Platform Economics</h2>
              <p className="text-gray-500 text-xs">Adjust the global cut taken from every ride.</p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex-1">
              <label className="text-[10px] font-black uppercase text-gray-500 block mb-2">Global Platform Cut (%)</label>
              <input 
                type="number" 
                value={globalSettings.commissionRate} 
                onChange={(e) => setGlobalSettings({commissionRate: e.target.value})}
                className="w-full bg-black border border-gray-800 rounded-xl px-4 py-3 outline-none focus:border-amber-500 transition-all font-mono text-amber-500"
              />
            </div>
            <button 
              onClick={handleGlobalUpdate}
              className="mt-6 bg-amber-500 text-black px-8 py-3 rounded-xl font-black uppercase text-xs hover:scale-105 transition-all"
            >
              Update Cut
            </button>
          </div>
        </div>

        <div className="bg-amber-500 p-6 rounded-3xl text-black flex flex-col justify-between shadow-xl shadow-amber-500/10">
          <ShieldCheck size={32} />
          <div>
            <h3 className="text-3xl font-black italic tracking-tighter">LIVE SYSTEM</h3>
            <p className="text-sm font-bold opacity-80 uppercase tracking-widest">Pricing Algorithm Active</p>
          </div>
        </div>
      </div>

      {/* 2. Controls */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-black uppercase tracking-tighter flex items-center gap-3">
          <DollarSign className="text-amber-500" /> Regional Rules
        </h1>
        <div className="flex gap-3">
          <button 
            onClick={downloadExcel}
            className="bg-gray-800 text-white px-4 py-3 rounded-xl font-black uppercase text-xs flex items-center gap-2 hover:bg-gray-700 transition-all border border-gray-700"
          >
            <Download size={16}/> Export Excel
          </button>
          <button 
            onClick={() => {
              if(!showForm) setFormData({...initialForm, platformCommissionPercent: globalSettings.commissionRate});
              setShowForm(!showForm);
            }}
            className="bg-white text-black px-6 py-3 rounded-xl font-black uppercase text-xs flex items-center gap-2"
          >
            {showForm ? <X size={16}/> : <Plus size={16}/>} {showForm ? "Close" : "Add Rule"}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="bg-[#111] border border-gray-800 rounded-3xl p-8 mb-10 shadow-2xl">
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-6">
              
              {/* Basic Fields */}
              <FormInput label="City" value={formData.city} onChange={v => setFormData({...formData, city: v})} placeholder="e.g. Mumbai" />
              <FormInput label="Area" value={formData.areaName} onChange={v => setFormData({...formData, areaName: v})} placeholder="e.g. Bandra" />
              <div>
                <label className="text-[10px] font-black text-gray-500 uppercase block mb-2">Vehicle</label>
                <select value={formData.vehicleType} onChange={e => setFormData({...formData, vehicleType: e.target.value})} className="w-full bg-black border border-gray-800 rounded-xl p-3 text-sm">
                  <option>Bike</option><option>Auto</option><option>Cab</option><option>Bus</option>
                </select>
              </div>
              <FormInput label="Commission %" type="number" value={formData.platformCommissionPercent} onChange={v => setFormData({...formData, platformCommissionPercent: v})} />
              
              {/* Pricing Rates */}
              <FormInput label="Base Fare (₹)" type="number" value={formData.baseFare} onChange={v => setFormData({...formData, baseFare: v})} />
              <FormInput label="Min Fare (₹)" type="number" value={formData.minimumFare} onChange={v => setFormData({...formData, minimumFare: v})} />
              <FormInput label="Per KM (₹)" type="number" value={formData.perKmRate} onChange={v => setFormData({...formData, perKmRate: v})} />
              <FormInput label="Per Minute (₹)" type="number" value={formData.perMinuteRate} onChange={v => setFormData({...formData, perMinuteRate: v})} />
              
              {/* Distance & Fees */}
              <FormInput label="Min Distance (KM)" type="number" value={formData.minimumDistanceKm} onChange={v => setFormData({...formData, minimumDistanceKm: v})} />
              <FormInput label="Cancel Fee (₹)" type="number" value={formData.cancellationFee} onChange={v => setFormData({...formData, cancellationFee: v})} />
              <FormInput label="GST (%)" type="number" value={formData.gstPercentage} onChange={v => setFormData({...formData, gstPercentage: v})} />
              <FormInput label="Max Discount (₹)" type="number" value={formData.maxDiscountAmount} onChange={v => setFormData({...formData, maxDiscountAmount: v})} />

              {/* Peak Hour Logic */}
              <FormInput label="Peak Start" type="time" value={formData.peakHours.start} onChange={v => setFormData({...formData, peakHours: {...formData.peakHours, start: v}})} />
              <FormInput label="Peak End" type="time" value={formData.peakHours.end} onChange={v => setFormData({...formData, peakHours: {...formData.peakHours, end: v}})} />
              <FormInput label="Peak Multiplier" type="number" value={formData.peakHourMultiplier} onChange={v => setFormData({...formData, peakHourMultiplier: v})} />
              <FormInput label="Night Multiplier" type="number" value={formData.nightChargeMultiplier} onChange={v => setFormData({...formData, nightChargeMultiplier: v})} />

              <div className="md:col-span-4 flex justify-end">
                <button type="submit" className="bg-amber-500 text-black px-12 py-4 rounded-xl font-black uppercase tracking-widest hover:bg-amber-400 transition-all">Deploy Rule</button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. Data Table */}
      <div className="bg-[#111] rounded-3xl border border-gray-800 overflow-hidden shadow-xl">
        <div className="p-4 border-b border-gray-800 flex items-center px-6">
           <Search size={18} className="text-gray-500 mr-4" />
           <input 
            type="text" 
            placeholder="Search by city..." 
            className="bg-transparent outline-none w-full text-sm font-bold"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
           />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-black/40 text-[10px] uppercase font-black text-gray-500 tracking-widest">
              <tr>
                <th className="p-6">Region</th>
                <th className="p-6">Vehicle</th>
                <th className="p-6">Base/Min</th>
                <th className="p-6">Comm %</th>
                <th className="p-6">KM Rate</th>
                <th className="p-6">Peak Window</th>
                <th className="p-6 text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/50">
              {currentData.map(c => (
                <tr key={c._id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="p-6"><span className="font-bold">{c.areaName}</span> <br/><span className="text-[10px] text-gray-500 font-black uppercase">{c.city}</span></td>
                  <td className="p-6"><span className="bg-gray-800 px-3 py-1 rounded text-[10px] font-black">{c.vehicleType}</span></td>
                  <td className="p-6 font-mono text-sm">₹{c.baseFare} / ₹{c.minimumFare}</td>
                  <td className="p-6 font-mono text-amber-500 font-bold">{c.platformCommissionPercent}%</td>
                  <td className="p-6 font-mono text-amber-500">₹{c.perKmRate}</td>
                  <td className="p-6 text-xs font-bold text-gray-400">
                    {c.peakHours?.start} - {c.peakHours?.end}
                  </td>
                  <td className="p-6 text-right">
                    <button onClick={() => { setFormData(c); setShowForm(true); }} className="p-2 text-gray-500 hover:text-white transition-colors"><Edit3 size={18}/></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const FormInput = ({ label, value, onChange, type="text", placeholder }) => (
  <div>
    <label className="text-[10px] font-black text-gray-500 uppercase block mb-2">{label}</label>
    <input 
      type={type} value={value} 
      onChange={e => onChange(e.target.value)} 
      placeholder={placeholder}
      className="w-full bg-black border border-gray-800 rounded-xl p-3 text-sm font-bold focus:border-amber-500 transition-all outline-none"
    />
  </div>
);

export default AdminPricing;