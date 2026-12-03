import React, { useState, useContext, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../context/AppContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { generateToken } from '../firebase'; // Web Fallback
import {
  User, Phone, Bike, FileText, Upload,
  ArrowRight, ArrowLeft, Loader2,
  ShieldCheck, Clock, LogIn, UserPlus, Sparkles, 
  AlertCircle, Lock, CheckCircle, Eye, EyeOff, ShieldAlert, ExternalLink, KeyRound, RefreshCw
} from 'lucide-react';

const DriverRegister = () => {
  const { backendUrl } = useContext(AppContext);

  // View States
  const [view, setView] = useState('login'); 
  const [step, setStep] = useState(1);
  const [forgotStep, setForgotStep] = useState(1); 
  
  // Logic States
  const [loading, setLoading] = useState(false);
  const [isWaiting, setIsWaiting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [blockedInfo, setBlockedInfo] = useState(null); 
  
  // Legal & OTP
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');

  // Form Data
  const [formData, setFormData] = useState({
    fullName: '', phone: '', email: '', password: '',
    vehicleType: 'Bike', vehicleModel: '', plateNumber: '',
  });

  const [files, setFiles] = useState({
    license: null, rcBook: null, aadhar: null, profilePhoto: null
  });

  // Photo Preview Logic
  const [previewUrl, setPreviewUrl] = useState(null);
  useEffect(() => {
    if (files.profilePhoto) {
      const url = URL.createObjectURL(files.profilePhoto);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [files.profilePhoto]);

  const handleInput = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleFileChange = (e) => setFiles({ ...files, [e.target.name]: e.target.files[0] });

  // --- ✅ NEW: Android Native Bridge Token Logic ---
  const fetchDeviceToken = async () => {
    try {
      // 1. Check for Android Native Bridge
      if (window.AndroidInterface && typeof window.AndroidInterface.getAndroidFCMToken === 'function') {
        const nativeToken = window.AndroidInterface.getAndroidFCMToken();
        if (nativeToken) {
          console.log("Using Native Android Token");
          return nativeToken;
        }
      }
      // 2. Fallback to Web FCM
      return await generateToken();
    } catch (err) {
      console.error("Token Retrieval Error:", err);
      return null;
    }
  };

  const syncLoginWithAndroid = (token) => {
    if (window.AndroidInterface && typeof window.AndroidInterface.onLoginSuccess === 'function') {
      window.AndroidInterface.onLoginSuccess(token);
    }
  };

  // --- API Handlers ---

  const requestOtp = async () => {
    if (!formData.phone || formData.phone.length !== 10) {
      toast.error("Enter valid 10-digit number");
      return false;
    }
    setLoading(true);
    try {
      const { data } = await axios.post(`${backendUrl}/driver/send-otp`, { 
        phone: formData.phone,
        purpose: view === 'forgot' ? 'reset' : 'register'
      });
      if (data.success) {
        setOtpSent(true);
        toast.success("Verification Code Sent!");
        return true;
      }
      return false;
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send OTP");
      return false;
    } finally { setLoading(false); }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!formData.phone || !formData.password) return toast.error("Phone & Password required");
    setLoading(true);
    try {
      // ✅ Use Native Token Bridge
      const fcmToken = await fetchDeviceToken();
      
      const { data } = await axios.post(`${backendUrl}/driver/login`, {
        phone: formData.phone,
        password: formData.password,
        deviceToken: fcmToken
      });

      if (data.success) {
        localStorage.setItem('driverToken', data.token);
        localStorage.setItem("sessionId", data.sessionId);
        
        // ✅ Sync with Android App
        syncLoginWithAndroid(data.token);

        if (data.driver.accountStatus === 'pending') {
          setIsWaiting(true);
        } else {
          window.location.href = '/driver/dashboard';
        }
      }
    } catch (err) {
      if (err.response?.status === 403) setBlockedInfo(err.response.data);
      else toast.error("Invalid Credentials");
    } finally { setLoading(false); }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (forgotStep === 1) {
        const success = await requestOtp();
        if (success) setForgotStep(2);
    } else {
        if (!otp || !formData.password) return toast.error("Enter OTP and New Password");
        setLoading(true);
        try {
            const { data } = await axios.post(`${backendUrl}/driver/reset-password`, {
                phone: formData.phone, otp, newPassword: formData.password
            });
            if (data.success) {
                toast.success("Password Updated!");
                setView('login');
                setForgotStep(1);
                setOtpSent(false);
            }
        } catch (err) { toast.error("Reset failed"); }
        finally { setLoading(false); }
    }
  };

  const handleRegister = async (e) => {
    if (e) e.preventDefault();
    if (!termsAccepted) return toast.error("Please accept the agreement");
    if (!otp) return toast.error("Please verify OTP");
    
    setLoading(true);
    try {
      // ✅ Use Native Token Bridge
      const fcmToken = await fetchDeviceToken();

      const data = new FormData();
      Object.keys(formData).forEach(key => data.append(key, formData[key]));
      data.append('otp', otp);
      data.append('deviceToken', fcmToken || "");
      data.append('termsAccepted', "true");
      data.append('license', files.license);
      data.append('rcBook', files.rcBook);
      data.append('aadhar', files.aadhar);
      data.append('profilePhoto', files.profilePhoto);
      
      const res = await axios.post(`${backendUrl}/driver/register`, data);
      
      if (res.data.success) {
        localStorage.setItem('driverToken', res.data.token);
        
        // ✅ Sync with Android App
        syncLoginWithAndroid(res.data.token);
        
        setIsWaiting(true);
      }
    } catch (error) { toast.error(error.response?.data?.message || "Registration Failed"); }
    finally { setLoading(false); }
  };

  if (isWaiting) return <WaitingScreen />;

  return (
    <div className="min-h-screen bg-white text-slate-900 flex items-center justify-center p-4 relative overflow-hidden font-sans">
      
      <div className="absolute inset-0 z-0">
          <div className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] bg-amber-50 rounded-full blur-[120px]" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-blue-50 rounded-full blur-[120px]" />
      </div>

      <motion.div 
        initial={{ y: 20, opacity: 0 }} 
        animate={{ y: 0, opacity: 1 }} 
        className="w-full max-w-xl bg-white border border-slate-200 shadow-[0_30px_100px_-20px_rgba(0,0,0,0.1)] rounded-[3rem] p-8 md:p-14 relative z-10 overflow-hidden"
      >
        <div className="flex flex-col items-center mb-10 relative z-10">
          <div className="w-16 h-16 bg-amber-500 rounded-2xl flex items-center justify-center shadow-xl shadow-amber-200 mb-4">
            <Bike size={32} className="text-white" strokeWidth={2.5} />
          </div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">GoSafey Captain</h1>
          <p className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.3em] mt-1">Enrollment & Command Center</p>
        </div>

        {view !== 'forgot' && (
          <div className="flex bg-slate-100 p-1.5 rounded-2xl mb-8 relative z-10">
            <button onClick={() => { setView('login'); setStep(1); setOtpSent(false); }} className={`flex-1 py-3.5 rounded-xl flex items-center justify-center gap-2 font-black text-xs uppercase transition-all ${view === 'login' ? 'bg-white text-slate-900 shadow-md' : 'text-slate-400'}`}>
              <LogIn size={16} /> Login
            </button>
            <button onClick={() => { setView('register'); setStep(1); setOtpSent(false); }} className={`flex-1 py-3.5 rounded-xl flex items-center justify-center gap-2 font-black text-xs uppercase transition-all ${view === 'register' ? 'bg-white text-slate-900 shadow-md' : 'text-slate-400'}`}>
              <UserPlus size={16} /> Register
            </button>
          </div>
        )}

        <AnimatePresence mode="wait">
          {view === 'forgot' ? (
            <motion.div key="forgot" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
                <div className="text-center">
                    <KeyRound className="mx-auto text-amber-500 mb-4" size={40} />
                    <h2 className="text-xl font-black text-slate-800 uppercase">Account Recovery</h2>
                </div>
                <InputBox icon={Phone} name="phone" placeholder="Your Phone Number" value={formData.phone} onChange={handleInput} disabled={forgotStep === 2} />
                {forgotStep === 2 && (
                    <motion.div initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="space-y-4">
                        <InputBox icon={ShieldCheck} name="otp" placeholder="6-Digit Reset Code" value={otp} onChange={(e) => setOtp(e.target.value)} />
                        <InputBox icon={Lock} name="password" type="password" placeholder="New Password" value={formData.password} onChange={handleInput} />
                    </motion.div>
                )}
                <button onClick={handleForgotPassword} className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl shadow-slate-200">
                    {loading ? <Loader2 className="animate-spin mx-auto" /> : forgotStep === 1 ? 'Verify Number' : 'Reset Password'}
                </button>
                <button onClick={() => {setView('login'); setForgotStep(1); setOtpSent(false);}} className="w-full text-[10px] font-black uppercase text-slate-400 hover:text-amber-600">Cancel Recovery</button>
            </motion.div>
          ) : view === 'login' ? (
            <motion.div key="login" initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 20, opacity: 0 }} className="space-y-5">
              <InputBox icon={Phone} name="phone" placeholder="Phone Number" value={formData.phone} onChange={handleInput} />
              <div className="relative">
                  <InputBox icon={Lock} name="password" type={showPassword ? "text" : "password"} placeholder="Password" value={formData.password} onChange={handleInput} />
                  <button onClick={() => setShowPassword(!showPassword)} className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-300">
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
              </div>
              <div className="text-right">
                  <button onClick={() => setView('forgot')} className="text-[10px] font-black uppercase text-amber-600 hover:underline">Forgot Password?</button>
              </div>
              <button onClick={handleLogin} disabled={loading} className="w-full bg-slate-900 text-white py-5 rounded-3xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-3 shadow-2xl">
                  {loading ? <Loader2 className="animate-spin" /> : 'Log In Command Center'}
              </button>
            </motion.div>
          ) : (
            <motion.div key="register" initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -20, opacity: 0 }} className="space-y-6">
              <div className="flex items-center justify-center gap-2 mb-6">
                {[1, 2, 3].map((i) => (
                  <div key={i} className={`h-1.5 rounded-full transition-all duration-300 ${step === i ? 'w-10 bg-amber-500 shadow-lg shadow-amber-200' : 'w-2 bg-slate-200'}`} />
                ))}
              </div>

              <form className="space-y-5">
                <AnimatePresence mode="wait">
                    {step === 1 && (
                        <motion.div key="s1" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-5">
                            <div className="flex justify-center mb-6">
                                <label className="relative cursor-pointer group">
                                    <div className="w-24 h-24 rounded-[2rem] bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden group-hover:border-amber-500 transition-all">
                                        {previewUrl ? <img src={previewUrl} className="w-full h-full object-cover" alt="p" /> : <User className="text-slate-200" size={32} />}
                                    </div>
                                    <div className="absolute -bottom-1 -right-1 bg-amber-500 p-2 rounded-xl text-white shadow-lg"><Upload size={14} strokeWidth={3} /></div>
                                    <input type="file" name="profilePhoto" className="hidden" onChange={handleFileChange} />
                                </label>
                            </div>
                            <InputBox icon={User} name="fullName" placeholder="Full Legal Name" value={formData.fullName} onChange={handleInput} />
                            <InputBox icon={Phone} name="phone" placeholder="Active Mobile Number" value={formData.phone} onChange={handleInput} />
                            <InputBox icon={Lock} name="password" type="password" placeholder="Create Password" value={formData.password} onChange={handleInput} />
                        </motion.div>
                    )}
                    {step === 2 && (
                        <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-5">
                            <div className="relative">
                                <Bike className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
                                <select name="vehicleType" className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-5 pl-16 pr-8 outline-none appearance-none font-bold text-sm text-slate-700 shadow-sm" onChange={handleInput}>
                                    <option value="Bike">Motorcycle</option>
                                    <option value="Auto">Auto Rickshaw</option>
                                    <option value="Cab">Cab / Car</option>
                                    <option value="Bus">Bus Service</option>
                                </select>
                            </div>
                            <InputBox icon={Sparkles} name="vehicleModel" placeholder="Vehicle Model" value={formData.vehicleModel} onChange={handleInput} />
                            <InputBox icon={FileText} name="plateNumber" placeholder="Number Plate (e.g. DL 01 ...)" value={formData.plateNumber} onChange={handleInput} />
                        </motion.div>
                    )}
                    {step === 3 && (
                        <motion.div key="s3" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
                            <FileUpload label="Driving License" name="license" file={files.license} onChange={handleFileChange} />
                            <FileUpload label="Registration Certificate" name="rcBook" file={files.rcBook} onChange={handleFileChange} />
                            <FileUpload label="Aadhar Document" name="aadhar" file={files.aadhar} onChange={handleFileChange} />

                            <div className="pt-2 space-y-4">
                                {otpSent ? (
                                    <InputBox icon={ShieldCheck} name="otp" placeholder="Enter OTP Code" value={otp} onChange={(e) => setOtp(e.target.value)} />
                                ) : (
                                    <button type="button" onClick={requestOtp} className="w-full bg-amber-500/10 text-amber-600 border border-amber-200 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-2 hover:bg-amber-500 hover:text-white transition-all">
                                        <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Get Verification Code
                                    </button>
                                )}
                            </div>

                            <label className={`flex items-start gap-4 p-5 rounded-3xl border-2 transition-all cursor-pointer ${termsAccepted ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-100'}`}>
                                <input type="checkbox" checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} className="w-5 h-5 rounded-lg mt-0.5 text-emerald-600 border-slate-300" />
                                <div className="flex-1">
                                    <p className="text-[11px] font-black uppercase tracking-tight text-slate-700 leading-none">Legal Consent</p>
                                    <p className="text-[10px] text-slate-400 mt-1 leading-tight">
                                        I accept the <a href={`/agreement?name=${encodeURIComponent(formData.fullName || 'Captain')}`} target="_blank" rel="noreferrer" className="text-amber-600 underline font-bold uppercase inline-flex items-center gap-1">Master Agreement <ExternalLink size={10} /></a>
                                    </p>
                                </div>
                            </label>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className="flex gap-4 pt-4">
                    {step > 1 && <button type="button" onClick={() => setStep(step - 1)} className="p-6 rounded-2xl bg-slate-100 text-slate-400 hover:bg-slate-200 transition-all"><ArrowLeft size={20} /></button>}
                    {step < 3 ? (
                        <button type="button" onClick={() => setStep(step + 1)} className="flex-1 bg-slate-900 text-white py-6 rounded-[2rem] font-black uppercase tracking-widest text-xs flex items-center justify-center gap-3 shadow-2xl hover:bg-black transition-all">Continue Journey <ArrowRight size={18} /></button>
                    ) : (
                        <button disabled={loading || !termsAccepted || !otpSent} onClick={handleRegister} className={`flex-1 py-6 rounded-[2rem] font-black uppercase tracking-widest text-xs transition-all ${!termsAccepted || !otpSent ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-amber-500 text-white shadow-xl shadow-amber-100 hover:bg-amber-600 active:scale-95'}`}>
                            {loading ? <Loader2 className="animate-spin mx-auto" /> : 'Finalize Registration'}
                        </button>
                    )}
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* --- BLOCK NOTIFICATION MODAL --- */}
      <AnimatePresence>
        {blockedInfo && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
                <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-white w-full max-w-sm rounded-[3rem] p-10 text-center shadow-2xl border border-red-50">
                    <ShieldAlert size={60} className="text-red-500 mx-auto mb-6" />
                    <h2 className="text-2xl font-black text-slate-900 uppercase italic">Access Denied</h2>
                    <div className="mt-8 bg-red-50/50 p-6 rounded-[2rem] text-left border border-red-100">
                        <p className="text-[9px] font-black text-red-400 uppercase tracking-widest mb-2">Audit Status:</p>
                        <p className="text-sm font-bold text-red-900 leading-relaxed italic">"{blockedInfo.reason}"</p>
                    </div>
                    <button onClick={() => setBlockedInfo(null)} className="w-full mt-10 py-5 bg-slate-900 text-white rounded-[1.5rem] font-black uppercase text-[10px] tracking-widest">Acknowledge</button>
                </motion.div>
            </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- Sub-Components ---

const InputBox = ({ icon: Icon, ...props }) => (
  <div className="relative group">
    <div className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-200 group-focus-within:text-amber-500 transition-colors duration-300"><Icon size={20} /></div>
    <input className="w-full bg-slate-50/50 border border-slate-100 rounded-[1.5rem] py-5 pl-16 pr-8 focus:bg-white focus:border-amber-500 outline-none transition-all placeholder:text-slate-200 font-bold text-sm text-slate-700 shadow-sm" {...props} />
  </div>
);

const FileUpload = ({ label, name, file, onChange }) => (
  <label className="flex items-center justify-between p-5 bg-white border border-slate-100 rounded-[1.5rem] cursor-pointer hover:bg-slate-50 transition-all border-b-[3px] hover:border-b-amber-500 group shadow-sm">
    <div className="flex items-center gap-4">
      <div className={`w-12 h-12 rounded-[1rem] flex items-center justify-center transition-all ${file ? 'bg-emerald-500 text-white shadow-lg' : 'bg-slate-50 text-slate-300'}`}>{file ? <CheckCircle size={24} /> : <Upload size={24} />}</div>
      <div className="text-left">
        <p className="text-[9px] font-black uppercase text-slate-400 leading-none mb-1">{label}</p>
        <p className="text-[10px] font-bold text-slate-600 truncate max-w-[150px]">{file ? file.name : 'Document Scan'}</p>
      </div>
    </div>
    <input type="file" name={name} className="hidden" onChange={onChange} accept="image/*" />
    <span className={`text-[9px] font-black uppercase px-4 py-2 rounded-xl transition-all ${file ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-50 text-slate-400 group-hover:bg-slate-900 group-hover:text-white'}`}>{file ? 'Ready' : 'Upload'}</span>
  </label>
);

const WaitingScreen = () => (
  <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8 text-center relative overflow-hidden">
    <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-amber-50 rounded-full blur-[100px]" />
    <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>
        <div className="w-40 h-40 bg-white rounded-[3.5rem] shadow-2xl flex items-center justify-center mb-10 mx-auto relative border border-slate-50 ring-8 ring-slate-50/50">
            <Clock className="text-amber-500 animate-pulse" size={80} />
        </div>
        <h1 className="text-4xl font-black text-slate-800 uppercase tracking-tighter mb-4 italic">Verification Queue</h1>
        <p className="text-slate-400 max-w-sm mb-12 leading-relaxed font-semibold">Our compliance desk is currently auditing your credentials. You will receive an automated notification once your account status is updated.</p>
        <button onClick={() => window.location.reload()} className="bg-slate-900 text-white px-12 py-5 rounded-[2.5rem] font-black uppercase tracking-[0.3em] text-[10px] shadow-2xl active:scale-95 border-b-4 border-black">Update Status</button>
    </motion.div>
  </div>
);

export default DriverRegister;
