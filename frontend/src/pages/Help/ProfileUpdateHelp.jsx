import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ChevronLeft, User, Mail, Edit3, Camera, 
  ChevronDown, MessageSquare, CheckCircle, 
  Info, ShieldCheck, Settings, AlertCircle
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const profileFaqs = [
  {
    id: 1,
    question: "How do I edit my Full Name?",
    answer: "Go to your Profile, tap on the 'Details' tab, and click the 'Official Name' row. A modal will appear where you can enter your corrected name. Tap 'Confirm Update' to save the changes to your identity record.",
    icon: <User className="text-amber-500" size={20} />
  },
  {
    id: 2,
    question: "How do I update my Email Address?",
    answer: "Under the 'Details' tab in your Profile, tap on the 'Email Address' row. Enter your new email and save. Note: We recommend using a verified email to receive trip receipts and security alerts.",
    icon: <Mail className="text-blue-500" size={20} />
  },
  {
    id: 3,
    question: "Can I change my Profile Photo?",
    answer: "Yes. Tap the Camera icon or your avatar on the main Profile card. You can either take a new photo or upload one from your gallery. Ensure your face is clearly visible for driver verification.",
    icon: <Camera className="text-emerald-500" size={20} />
  },
  {
    id: 4,
    question: "Why can't I edit some details?",
    answer: "Details like your 'Verified Mobile Number' and 'Member Since' date are locked for security and anti-fraud purposes. If there is a typo in these fields, manual verification via support is required.",
    icon: <ShieldCheck className="text-purple-500" size={20} />
  },
  {
    id: 5,
    question: "How long does it take to update?",
    answer: "Name and Email updates happen instantly. Profile photo updates are also immediate but may undergo a brief background review to ensure they comply with our community safety standards.",
    icon: <CheckCircle className="text-blue-400" size={20} />
  }
];

const FAQCard = ({ faq, isOpen, toggle }) => {
  return (
    <motion.div 
      layout
      onClick={toggle}
      className={`relative overflow-hidden transition-all duration-500 cursor-pointer border ${
        isOpen ? "bg-white border-amber-500 shadow-2xl scale-[1.02]" : "bg-white/60 border-slate-100 shadow-sm"
      } rounded-[2.5rem] p-6`}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className={`p-3.5 rounded-2xl transition-colors duration-500 ${isOpen ? "bg-slate-900 text-amber-500 shadow-lg shadow-amber-200/20" : "bg-slate-100 text-slate-400"}`}>
            {faq.icon}
          </div>
          <h3 className={`text-[13px] font-black uppercase tracking-tight leading-tight ${isOpen ? "text-slate-900" : "text-slate-600"}`}>
            {faq.question}
          </h3>
        </div>
        <motion.div animate={{ rotate: isOpen ? 180 : 0 }} className="text-slate-300">
          <ChevronDown size={20} />
        </motion.div>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
          >
            <div className="pt-6 mt-4 border-t border-slate-50">
              <p className="text-[11px] font-bold text-slate-500 leading-relaxed uppercase tracking-wide italic">
                {faq.answer}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const ProfileUpdateHelp = () => {
  const [openId, setOpenId] = useState(null);
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans pb-32 overflow-x-hidden">
      
      {/* 1. PREMIUM HEADER */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-2xl border-b border-slate-100 px-6 py-6 flex items-center justify-between">
        <button 
          onClick={() => navigate(-1)}
          className="p-3 bg-slate-900 text-amber-500 rounded-2xl active:scale-90 transition-all shadow-lg"
        >
          <ChevronLeft size={20} />
        </button>
        <div className="text-center">
            <h1 className="text-lg font-black italic uppercase tracking-tighter leading-none">Profile <span className="text-amber-500">Update</span></h1>
            <p className="text-[8px] font-bold uppercase tracking-[0.3em] text-slate-400 mt-1">Management Guide</p>
        </div>
        <div className="w-10" />
      </header>

      <div className="p-6 space-y-8 max-w-lg mx-auto">
        
        {/* 2. HERO SECTION */}
        <section className="text-center py-4">
          <div className="w-24 h-24 bg-amber-100 rounded-[2.5rem] flex items-center justify-center mx-auto mb-6 shadow-inner border border-amber-200">
            <Edit3 className="text-amber-600" size={40} />
          </div>
          <h2 className="text-3xl font-black uppercase italic tracking-tighter">Manage <span className="text-amber-500">Identity</span></h2>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] mt-2">Official Protocol Guide</p>
        </section>

        {/* 3. QUICK INFO NOTICE */}
        <div className="bg-slate-900 text-white p-6 rounded-[2.5rem] flex items-start gap-4 shadow-xl">
            <div className="p-2 bg-amber-500/20 rounded-xl">
                <Info size={18} className="text-amber-500" />
            </div>
            <p className="text-[10px] font-bold uppercase tracking-widest leading-relaxed opacity-80">
                Regularly updating your profile ensures better <span className="text-amber-400">Account Security</span> and helps Captains identify you quickly during pickup.
            </p>
        </div>

        {/* 4. FAQ ACCORDION LIST */}
        <div className="space-y-4">
          {profileFaqs.map((faq) => (
            <FAQCard 
              key={faq.id} 
              faq={faq} 
              isOpen={openId === faq.id} 
              toggle={() => setOpenId(openId === faq.id ? null : faq.id)} 
            />
          ))}
        </div>

        {/* 5. DIRECT ACTION CTA */}
        <motion.div 
          whileTap={{ scale: 0.95 }}
          onClick={() => navigate("/profile")}
          className="bg-amber-500 text-slate-900 p-8 rounded-[3rem] shadow-xl relative overflow-hidden flex flex-col items-center cursor-pointer group"
        >
          <div className="relative z-10 text-center">
            <Settings className="mx-auto mb-3 group-hover:rotate-90 transition-transform duration-700" size={32} />
            <h3 className="text-lg font-black uppercase italic tracking-tighter">Go to Settings</h3>
            <p className="text-[9px] font-black opacity-60 uppercase tracking-widest mt-1">Direct link to profile details</p>
            <button className="mt-6 bg-slate-900 text-amber-500 px-10 py-4 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] active:scale-95 shadow-2xl">
              Open Profile Now
            </button>
          </div>
          <User className="absolute -right-6 -bottom-6 text-slate-900 opacity-[0.05] rotate-12" size={160} />
        </motion.div>

        {/* 6. SUPPORT FOOTER */}
        <div className="text-center space-y-2">
            <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Unable to update specific fields?</p>
            <button className="text-[10px] font-black text-blue-500 uppercase tracking-widest border-b border-blue-500 pb-1">
                Contact Identity Support
            </button>
        </div>

      </div>
    </div>
  );
};

export default ProfileUpdateHelp;