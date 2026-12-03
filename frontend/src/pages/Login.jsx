import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../context/AppContext'; 
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion'; 
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { generateToken } from '../firebase'; // Web FCM logic
 
const RESEND_TIMER_SECONDS = 30;
 
const Logo3D = () => (
  <div className="relative w-20 h-20 mb-6 mx-auto perspective-500 group">
    <div className="absolute inset-0 bg-amber-400 rounded-2xl transform rotate-6 shadow-2xl group-hover:rotate-12 transition-all duration-500"></div>
    <div className="absolute inset-0 bg-gray-900 rounded-2xl flex items-center justify-center transform -rotate-3 shadow-xl group-hover:-rotate-6 transition-all duration-500 z-10 border-2 border-amber-400">
      <span className="text-4xl font-black text-amber-400 tracking-tighter">R</span>
    </div>
  </div>
);

const UserIcon = (props) => (<svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" /></svg>);
const PhoneIcon = (props) => (<svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3" /></svg>);
const LockIcon = (props) => (<svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-6 3h18a2.25 2.25 0 01-2.25 2.25H4.5A2.25 2.25 0 012.25 13.5z" /></svg>);
const BackArrow = () => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg>);
 
const Input3D = ({ label, type, name, value, onChange, placeholder, icon: Icon, error, disabled, prefix }) => (
  <div className="mb-6 group">
    <label htmlFor={name} className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2 ml-1 transition-colors group-focus-within:text-amber-600">
      {label}
    </label>
    <div className={`relative flex items-center bg-white rounded-xl overflow-hidden transition-all duration-300 transform border-2 ${error ? 'border-red-400 shadow-[0_0_15px_rgba(248,113,113,0.3)]' : 'border-gray-100 focus-within:border-amber-400 focus-within:shadow-[0_4px_20px_rgba(255,193,7,0.2)]'}`}>
      <div className="pl-4 text-gray-400 group-focus-within:text-amber-500 transition-colors">
        {Icon && <Icon className="h-6 w-6" />}
      </div>
      {prefix && <span className="pl-3 pr-1 text-gray-500 font-bold text-lg select-none">{prefix}</span>}
      <input
        type={type} name={name} id={name} value={value} onChange={onChange} placeholder={placeholder} disabled={disabled}
        className="block w-full py-4 px-3 text-lg text-gray-800 font-semibold placeholder-gray-300 bg-transparent focus:outline-none"
      />
    </div>
    {error && (
        <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="mt-2 text-sm text-red-500 font-medium pl-1 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 inline-block"></span> {error}
        </motion.p>
    )}
  </div>
);

const Button3D = ({ onClick, children, disabled, variant = 'primary' }) => {
    const isPrimary = variant === 'primary';
    const bgClass = isPrimary ? 'bg-[#FFC107]' : 'bg-gray-800';
    const borderClass = isPrimary ? 'border-amber-600' : 'border-gray-950';
    const textClass = isPrimary ? 'text-gray-900' : 'text-white';
    
    return (
        <motion.button
          onClick={onClick} disabled={disabled}
          whileHover={!disabled ? { y: -2 } : {}}
          whileTap={!disabled ? { y: 2, borderBottomWidth: '0px', marginTop: '4px' } : {}}
          className={`w-full relative py-4 px-6 rounded-xl text-lg font-black tracking-wider uppercase transition-all duration-100 ease-out border-b-[4px] disabled:opacity-50 disabled:cursor-not-allowed disabled:border-b-0 disabled:translate-y-1 shadow-lg hover:shadow-xl ${bgClass} ${borderClass} ${textClass}`}
        >
          {disabled ? <span className="opacity-70">Processing...</span> : children}
        </motion.button>
    );
};
 
export const Login = () => {
  const { 
    backendUrl, saveToken, setUser, 
    token, user, 
    driverToken, driver, 
    isAuthLoading 
  } = useContext(AppContext);

  const API_BASE_URL = `${backendUrl}/user`; 
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [isExistingUser, setIsExistingUser] = useState(null);
  const [formData, setFormData] = useState({ name: '', phone: '', otp: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [apiMessage, setApiMessage] = useState({ type: '', text: '' }); 
  const [resendTimer, setResendTimer] = useState(0);

  // --- REDIRECT LOGIC ---
  useEffect(() => {
    if (!isAuthLoading) {
      if (driverToken && driver) {
        navigate('/driver/dashboard'); 
      } 
      else if (token && user) {
        navigate('/dashboard');
      }
    }
  }, [token, user, driverToken, driver, isAuthLoading, navigate]);

  useEffect(() => {
    let timerId;
    if (resendTimer > 0) timerId = setInterval(() => setResendTimer((p) => p - 1), 1000);
    return () => clearInterval(timerId);
  }, [resendTimer]);

  if (isAuthLoading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-gray-50">
        <div className="w-12 h-12 border-4 border-amber-400 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-gray-600 font-bold animate-pulse">Verifying Session...</p>
      </div>
    );
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'phone' && value.length > 10) return;
    if (name === 'otp' && value.length > 6) return;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
    setApiMessage({ type: '', text: '' });
  };

  const validatePhone = () => {
    if (!/^\d{10}$/.test(formData.phone)) { setErrors({phone: 'Invalid Phone Number'}); return false; }
    return true;
  };
  const validateName = () => {
    if (!formData.name.trim()) { setErrors({name: 'Name is required'}); return false; }
    return true;
  };
  const validateOtp = () => {
    if (!/^\d{4,6}$/.test(formData.otp)) { setErrors({otp: 'Enter valid OTP'}); return false; }
    return true;
  };

  const handlePhoneSubmit = async () => {
    if (!validatePhone()) return;
    setLoading(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/check-user`, { phone: formData.phone });
      if (response.data.exists) {
        setIsExistingUser(true);
        await handleSendOtp(true);
      } else {
        setIsExistingUser(false);
        setStep(2);
        setLoading(false);
      }
    } catch (error) {
      setApiMessage({ type: 'error', text: error.response?.data?.message || 'Connection Error' });
      setLoading(false);
    }
  };

  const handleSendOtp = async (skipLoading = false) => {
    if (!skipLoading) setLoading(true);
    if (step === 2 && !isExistingUser && !validateName()) { setLoading(false); return; }
    
    try {
      await axios.post(`${API_BASE_URL}/send-otp`, { phone: formData.phone, fullName: formData.name });
      setStep(3);
      setResendTimer(RESEND_TIMER_SECONDS);
    } catch (error) {
      setApiMessage({ type: 'error', text: error.response?.data?.message || 'Failed to send OTP' });
    } finally {
      setLoading(false);
    }
  };

  // ✅ Optimized FCM Token Retrieval Logic
  const fetchDeviceToken = async () => {
    try {
      // 1. Android App Bridge Check
      if (window.AndroidInterface && typeof window.AndroidInterface.getAndroidFCMToken === 'function') {
        const nativeToken = window.AndroidInterface.getAndroidFCMToken();
        if (nativeToken) return nativeToken;
      }
      
      // 2. Fallback to Web FCM
      return await generateToken();
    } catch (err) {
      console.error("FCM Token Error:", err);
      return null;
    }
  };

  const handleLogin = async () => {
    if (!validateOtp()) return;
    setLoading(true);
    try {
      // ✅ Get Token (Android Native or Web)
      const fcmToken = await fetchDeviceToken();

      const response = await axios.post(`${API_BASE_URL}/login`, { 
        phone: formData.phone, 
        otp: formData.otp, 
        fullName: formData.name,
        deviceToken: fcmToken // Pass correct token
      });

      const { token: jwt, data: { user: userData }, message } = response.data;
      
      // ✅ Inform Android App about successful login
      if (window.AndroidInterface && typeof window.AndroidInterface.onLoginSuccess === 'function') {
        window.AndroidInterface.onLoginSuccess(jwt);
      }

      saveToken(jwt);
      setUser(userData);
      
      if (message && message.toLowerCase().includes('restored')) {
          toast.success("Account Restored!", { duration: 4000 });
      } else {
          toast.success(`Welcome, ${userData.fullName.split(' ')[0]}!`);
      }

      navigate('/dashboard'); 
      
    } catch (error) {
      setApiMessage({ type: 'error', text: error.response?.data?.message || 'Verification Failed' });
    } finally {
      setLoading(false);
    }
  };

  const slideVariants = {
    hidden: { x: 50, opacity: 0 },
    visible: { x: 0, opacity: 1, transition: { type: 'spring', stiffness: 100, damping: 20 } },
    exit: { x: -50, opacity: 0, transition: { duration: 0.2 } }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 relative overflow-hidden bg-gray-50">
      
      {/* Background Blobs */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute -top-20 -left-20 w-96 h-96 bg-amber-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-yellow-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-32 left-20 w-96 h-96 bg-orange-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000"></div>
      </div>

      <div className="relative w-full max-w-md">
        <div className="mt-6 text-center z-20 relative">
          <button
            onClick={() => navigate("/driverR")}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-gray-700 rounded-full bg-white/50 backdrop-blur-md hover:bg-amber-400 hover:text-white transition-all shadow-sm border border-white"
          >
            <span className="w-5 h-5 flex items-center justify-center rounded-full bg-amber-400 text-gray-900 text-[10px]">🚗</span>
            Earn with us
          </button>
        </div>

        <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="bg-white/80 backdrop-blur-xl rounded-[2.5rem] shadow-2xl border border-white/50 p-8 sm:p-10 relative z-10 mt-4"
        >
          <Logo3D />
          <div className="text-center mb-8">
            <h2 className="text-3xl font-black text-gray-900 tracking-tight">
              {step === 1 ? 'Get Moving' : step === 2 ? 'Who are you?' : 'Verify It'}
            </h2>
            <p className="text-gray-500 mt-2 font-medium">
                {step === 1 && 'Enter your phone to start the ride.'}
                {step === 2 && 'We need your name for the invoice.'}
                {step === 3 && `Code sent to +91 ${formData.phone}`}
            </p>
          </div>

          <AnimatePresence>
            {apiMessage.text && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                    className={`mb-6 p-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 border-l-4 shadow-sm ${
                    apiMessage.type === 'error' ? 'bg-red-50 text-red-600 border-red-500' : 'bg-green-50 text-green-700 border-green-500'
                }`}>
                    {apiMessage.text}
                </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={(e) => e.preventDefault()}>
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div key="step1" variants={slideVariants} initial="hidden" animate="visible" exit="exit">
                  <Input3D label="Mobile Number" type="tel" name="phone" value={formData.phone} onChange={handleChange} icon={PhoneIcon} prefix="+91" placeholder="98765 43210" error={errors.phone} disabled={loading} />
                  <Button3D onClick={handlePhoneSubmit} disabled={loading || formData.phone.length !== 10}>
                    {loading ? 'Searching...' : 'Continue'}
                  </Button3D>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div key="step2" variants={slideVariants} initial="hidden" animate="visible" exit="exit">
                  <div className="flex justify-start mb-4">
                     <button onClick={() => setStep(1)} className="text-sm text-gray-400 hover:text-gray-800 flex items-center gap-1 font-bold transition-colors"><BackArrow /> Back</button>
                  </div>
                  <Input3D label="Full Name" type="text" name="name" value={formData.name} onChange={handleChange} icon={UserIcon} placeholder="Sanjeev Kumar" error={errors.name} disabled={loading} />
                  <Button3D onClick={handleSendOtp} disabled={loading || !formData.name.trim()}>
                    {loading ? 'Sending...' : 'Get OTP'}
                  </Button3D>
                </motion.div>
              )}

               {step === 3 && (
                <motion.div key="step3" variants={slideVariants} initial="hidden" animate="visible" exit="exit">
                  <div className="flex justify-start mb-4">
                     <button onClick={() => { setStep(1); setFormData(p=>({...p, otp:''})); }} className="text-sm text-gray-400 hover:text-gray-800 flex items-center gap-1 font-bold transition-colors"><BackArrow /> Change Number</button>
                  </div>
                  <Input3D label="One Time Password" type="number" name="otp" value={formData.otp} onChange={handleChange} icon={LockIcon} placeholder="• • • • • •" error={errors.otp} disabled={loading} />
                  <Button3D onClick={handleLogin} disabled={loading || formData.otp.length < 4}>
                    {loading ? 'Verifying...' : 'Ride On'}
                  </Button3D>
                  <div className="mt-6 text-center">
                    {resendTimer > 0 ? (
                        <p className="text-sm font-bold text-gray-400">Resend in <span className="text-amber-500">{resendTimer}s</span></p>
                    ) : (
                        <button type="button" onClick={() => handleSendOtp(false)} disabled={loading} className="text-sm font-black text-gray-800 hover:text-amber-600 underline decoration-2 underline-offset-4 transition-all">Resend OTP</button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </motion.div>
      </div>

      <style jsx>{`
        @keyframes blob {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        .animate-blob { animation: blob 7s infinite; }
        .animation-delay-2000 { animation-delay: 2s; }
        .animation-delay-4000 { animation-delay: 4s; }
      `}</style>
    </div>
  );
};