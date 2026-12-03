import React, { useState, useContext, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { AppContext } from '../../context/AppContext';
import { 
  UserPlus, Shield, Camera, X, Mail, Phone, Lock,
  Briefcase, MapPin, CheckCircle, Loader2,
  FileText, User, Smartphone, Building, 
  Calendar, CreditCard, HeartPulse, Sparkles,
  ChevronDown, BadgeCheck
} from 'lucide-react';
import { toast } from 'react-toastify';

const AddStaff = () => {
  const {authAxios  } = useContext(AppContext);
  const fileInputRef = useRef(null);
  const govtInputRef = useRef(null);

  const [btnLoading, setBtnLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  // Form States - Aligned with your Mongoose Enums
  const [formData, setFormData] = useState({
    name: '', email: '', phone: '', password: '', 
    role: 'staff', // Enum: ["staff", "manager", "admin", "superadmin"]
    employeeId: '', 
    department: 'Operations', // Enum: ["HR", "Operations", "Support", "Finance", "Technical", "Sales"]
    designation: '',
    employmentType: 'full-time', // Enum: ["full-time", "part-time", "contract", "intern"]
    salary: '', joiningDate: '',
    governmentIdType: 'aadhaar', // Enum: ["aadhaar", "pan", "passport", "driving_license"]
    governmentIdNumber: '',
  });

  const [address, setAddress] = useState({ street: '', city: '', state: '', pincode: '', country: 'India' });
  const [emergencyContact, setEmergencyContact] = useState({ name: '', relationship: '', phone: '' });
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [govtIdPhoto, setGovtIdPhoto] = useState(null);

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    if(!profilePhoto) return toast.error("Profile photo is mandatory");
    
    setBtnLoading(true);
    const data = new FormData();
    
    Object.keys(formData).forEach(key => data.append(key, formData[key]));
    data.append('address', JSON.stringify(address));
    data.append('emergencyContact', JSON.stringify(emergencyContact));
    data.append('bankDetails', JSON.stringify({
      accountHolderName: '', accountNumber: '', ifscCode: '', bankName: ''
    }));
    
    if (profilePhoto) data.append('profilePhoto', profilePhoto);
    if (govtIdPhoto) data.append('govtIdPhoto', govtIdPhoto);

    try {
      const res = await authAxios.post('/staffro/st/adds', data);
      if (res.data.success) {
        setSuccess(true);
        toast.success("Staff member onboarded successfully!");
        window.scrollTo({ top: 0, behavior: 'smooth' });
        // Reset Logic can go here
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Registration failed");
    } finally {
      setBtnLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans p-4 md:p-8 lg:p-12 selection:bg-amber-100">
      <div className="max-w-7xl mx-auto">
        
        {/* --- HEADER SECTION --- */}
        <header className="mb-12 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <div className="flex items-center gap-3 mb-4">
               <span className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-600 text-[10px] font-black uppercase tracking-widest rounded-full border border-amber-100">
                 <Sparkles size={12} /> Personnel Management
               </span>
               <span className="h-1 w-1 rounded-full bg-slate-300"></span>
               <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">v2.4 Node-Secure</span>
            </div>
            <h1 className="text-4xl md:text-6xl font-black tracking-tight text-slate-900 leading-tight">
              Create <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-500 to-orange-600">Staff Profile</span>
            </h1>
            <p className="text-slate-500 text-sm font-medium mt-2 max-w-xl">
              Onboard new team members into the core HR system. Please ensure all legal documents are verified before submission.
            </p>
          </motion.div>

          <div className="hidden lg:flex items-center gap-6 bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
             <div className="text-right">
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">System Load</p>
                <p className="text-sm font-black text-green-500">Optimum (0.4ms)</p>
             </div>
             <div className="h-12 w-[1px] bg-slate-100"></div>
             <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-500 ${success ? 'bg-green-500 text-white' : 'bg-slate-900 text-white shadow-xl shadow-slate-200'}`}>
                {success ? <BadgeCheck size={28} /> : <UserPlus size={24} />}
             </div>
          </div>
        </header>

        <form onSubmit={handleCreateStaff} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* --- LEFT COLUMN: MEDIA & KYC (STAYS STICKY ON DESKTOP) --- */}
          <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-8">
            <section className="bg-white p-6 md:p-8 rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <Camera size={80} />
              </div>
              
              <h2 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-8 flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Identity Assets
              </h2>
              
              {/* Profile Photo Upload */}
              <div 
                onClick={() => fileInputRef.current.click()}
                className="relative group mx-auto w-48 h-48 md:w-56 md:h-56 bg-slate-50 rounded-[3rem] border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 overflow-hidden hover:border-amber-400 hover:bg-white transition-all duration-500 cursor-pointer"
              >
                {profilePhoto ? (
                  <img src={URL.createObjectURL(profilePhoto)} className="w-full h-full object-cover" alt="Preview" />
                ) : (
                  <div className="flex flex-col items-center p-6 text-center">
                    <div className="w-12 h-12 bg-white rounded-2xl shadow-sm flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                        <Camera size={20} className="text-slate-400 group-hover:text-amber-500" />
                    </div>
                    <p className="text-[10px] font-bold uppercase tracking-tight">Drop Profile Image</p>
                    <p className="text-[9px] text-slate-300 mt-1">PNG, JPG up to 5MB</p>
                  </div>
                )}
                <input type="file" ref={fileInputRef} className="hidden" onChange={(e) => setProfilePhoto(e.target.files[0])} />
              </div>

              {/* KYC Doc Upload */}
              <div className="mt-8 space-y-3">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Verified Documents</p>
                <button 
                  type="button"
                  onClick={() => govtInputRef.current.click()}
                  className="w-full flex items-center justify-between p-4 bg-slate-50 border border-slate-100 rounded-2xl hover:bg-white hover:shadow-md transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-xl transition-colors ${govtIdPhoto ? 'bg-green-100 text-green-600' : 'bg-white text-slate-400 group-hover:text-amber-500'}`}>
                        <FileText size={18} />
                    </div>
                    <div className="text-left">
                       <p className="text-[11px] font-bold text-slate-700">Govt ID Proof</p>
                       <p className="text-[9px] text-slate-400 uppercase">{govtIdPhoto ? govtIdPhoto.name.slice(0,15)+'...' : 'Not Uploaded'}</p>
                    </div>
                  </div>
                  {govtIdPhoto ? <CheckCircle size={18} className="text-green-500" /> : <ChevronDown size={18} className="text-slate-300" />}
                  <input type="file" ref={govtInputRef} className="hidden" onChange={(e) => setGovtIdPhoto(e.target.files[0])} />
                </button>
              </div>
            </section>

            <div className="bg-slate-900 p-8 rounded-[2.5rem] text-white overflow-hidden relative shadow-2xl shadow-slate-200">
                <Shield className="text-amber-400 mb-4 animate-pulse" size={28} />
                <h4 className="text-sm font-black uppercase tracking-tight">Onboarding Policy</h4>
                <p className="text-[11px] text-slate-400 font-medium mt-2 leading-relaxed">
                   Accounts are created in "Active" status by default. System passwords should be shared via secure internal channels only.
                </p>
            </div>
          </div>

          {/* --- RIGHT COLUMN: DATA ENTRY --- */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* 1. Core Credentials */}
            <div className="bg-white p-6 md:p-10 rounded-[2.5rem] border border-slate-100 shadow-sm">
              <div className="flex items-center gap-3 mb-8">
                <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600">
                  <User size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-slate-900">Primary Identity</h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Basic Login Information</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <FormInput label="Full Name" placeholder="Ex: Rahul Sharma" value={formData.name} onChange={(v) => setFormData({...formData, name: v})} />
                <FormInput label="Official Email" type="email" placeholder="staff@company.com" value={formData.email} onChange={(v) => setFormData({...formData, email: v})} />
                <FormInput label="Primary Phone" placeholder="+91 00000 00000" value={formData.phone} onChange={(v) => setFormData({...formData, phone: v})} />
                <FormInput label="Access Password" type="password" placeholder="Min 6 characters" value={formData.password} onChange={(v) => setFormData({...formData, password: v})} />
              </div>
            </div>

            {/* 2. Work & Assignment */}
            <div className="bg-white p-6 md:p-10 rounded-[2.5rem] border border-slate-100 shadow-sm">
              <div className="flex items-center gap-3 mb-8">
                <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
                  <Briefcase size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-slate-900">Employment Details</h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Role & Compensation</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <FormInput label="Employee ID" placeholder="STF-1001" value={formData.employeeId} onChange={(v) => setFormData({...formData, employeeId: v})} />
                <FormSelect 
                  label="System Role" 
                  options={["staff", "manager", "admin", "superadmin"]} 
                  value={formData.role}
                  onChange={(v) => setFormData({...formData, role: v})} 
                />
                <FormSelect 
                  label="Department" 
                  options={["Operations", "HR", "Support", "Finance", "Technical", "Sales","Marketing"]} 
                  value={formData.department}
                  onChange={(v) => setFormData({...formData, department: v})} 
                />
                <FormInput label="Designation" placeholder="Senior Associate" value={formData.designation} onChange={(v) => setFormData({...formData, designation: v})} />
                <FormSelect 
                  label="Employment Type" 
                  options={["full-time", "part-time", "contract", "intern"]} 
                  value={formData.employmentType}
                  onChange={(v) => setFormData({...formData, employmentType: v})} 
                />
                <FormInput label="Annual Salary (₹)" type="number" placeholder="600000" value={formData.salary} onChange={(v) => setFormData({...formData, salary: v})} />
                <FormInput label="Date of Joining" type="date" value={formData.joiningDate} onChange={(v) => setFormData({...formData, joiningDate: v})} />
                
                <div className="grid grid-cols-2 gap-4">
                  <FormSelect 
                    label="ID Type" 
                    options={["aadhaar", "pan", "passport", "driving_license"]} 
                    value={formData.governmentIdType}
                    onChange={(v) => setFormData({...formData, governmentIdType: v})} 
                  />
                  <FormInput label="ID Number" placeholder="XXXX-XXXX" value={formData.governmentIdNumber} onChange={(v) => setFormData({...formData, governmentIdNumber: v})} />
                </div>
              </div>
            </div>

            {/* 3. Address & Emergency */}
            <div className="bg-white p-6 md:p-10 rounded-[2.5rem] border border-slate-100 shadow-sm">
              <div className="flex items-center gap-3 mb-8">
                <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center text-red-600">
                  <HeartPulse size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-slate-900">Contact & Support</h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Emergency Information</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <FormInput label="Emergency Contact Name" placeholder="Guardian/Spouse" value={emergencyContact.name} onChange={(v) => setEmergencyContact({...emergencyContact, name: v})} />
                <FormInput label="Emergency Phone" placeholder="+91..." value={emergencyContact.phone} onChange={(v) => setEmergencyContact({...emergencyContact, phone: v})} />
                <div className="md:col-span-2">
                  <FormInput label="Residential Address" placeholder="Street, Locality, House No." value={address.street} onChange={(v) => setAddress({...address, street: v})} />
                </div>
                <FormInput label="City" placeholder="City" value={address.city} onChange={(v) => setAddress({...address, city: v})} />
                <FormInput label="Pincode" placeholder="000000" value={address.pincode} onChange={(v) => setAddress({...address, pincode: v})} />
              </div>
            </div>

            {/* FINAL ACTION */}
            <div className="pt-6 pb-12">
              <motion.button 
                whileTap={{ scale: 0.98 }}
                disabled={btnLoading}
                className={`w-full py-6 md:py-8 rounded-[2rem] font-black uppercase text-xs md:text-sm tracking-[0.3em] shadow-2xl transition-all duration-500 flex items-center justify-center gap-4 ${
                  success ? 'bg-green-500 text-white shadow-green-200' : 'bg-slate-900 text-white hover:bg-slate-800 shadow-slate-300'
                }`}
              >
                {btnLoading ? (
                  <Loader2 className="animate-spin" size={24} />
                ) : success ? (
                  <><CheckCircle size={24} /> Enrollment Complete</>
                ) : (
                  <><UserPlus size={22} /> Commit Staff Profile</>
                )}
              </motion.button>
              
              <AnimatePresence>
                {success && (
                  <motion.p 
                    initial={{ opacity: 0, y: 10 }} 
                    animate={{ opacity: 1, y: 0 }} 
                    className="text-center mt-6 text-xs font-bold text-green-600 flex items-center justify-center gap-2"
                  >
                    <BadgeCheck size={16} /> Registry updated. Redirecting to dashboard...
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

          </div>
        </form>
      </div>

      <footer className="max-w-7xl mx-auto mt-12 pb-12 border-t border-slate-100 pt-12 text-center">
         <div className="flex justify-center gap-8 mb-6">
            <Shield size={20} className="text-slate-200" />
            <Lock size={20} className="text-slate-200" />
            <CheckCircle size={20} className="text-slate-200" />
         </div>
         <p className="text-[10px] text-slate-300 font-black uppercase tracking-[0.6em]">Rapido Core HR Systems • SSL Encrypted</p>
      </footer>
    </div>
  );
};

// --- ENHANCED INPUT COMPONENT ---
const FormInput = ({ label, type="text", placeholder, value, onChange }) => (
  <div className="space-y-2 group">
    <label className="text-[10px] font-black uppercase text-slate-400 ml-4 tracking-widest transition-colors group-focus-within:text-amber-600">
      {label}
    </label>
    <input 
      required
      type={type} 
      value={value}
      placeholder={placeholder} 
      className="w-full bg-slate-50 border-2 border-transparent p-4 md:p-5 rounded-2xl font-bold text-sm focus:bg-white focus:border-amber-500/20 focus:ring-4 focus:ring-amber-500/5 outline-none transition-all placeholder:text-slate-300 text-slate-700 shadow-inner"
      onChange={(e) => onChange(e.target.value)}
    />
  </div>
);

// --- CUSTOM SELECT COMPONENT (Matches Enums) ---
const FormSelect = ({ label, options, value, onChange }) => (
  <div className="space-y-2">
    <label className="text-[10px] font-black uppercase text-slate-400 ml-4 tracking-widest">
      {label}
    </label>
    <div className="relative">
      <select 
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-slate-50 border-2 border-transparent p-4 md:p-5 rounded-2xl font-bold text-sm focus:bg-white focus:border-amber-500/20 outline-none appearance-none cursor-pointer transition-all shadow-inner text-slate-700 capitalize"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>{opt.replace('_', ' ')}</option>
        ))}
      </select>
      <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
        <ChevronDown size={18} />
      </div>
    </div>
  </div>
);

export default AddStaff;