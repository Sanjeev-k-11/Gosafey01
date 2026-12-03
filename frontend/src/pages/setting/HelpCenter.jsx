import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../../context/AppContext';
import { motion } from 'framer-motion';
import {
  HelpCircle, MessageSquare, Package, AlertCircle,
  ChevronRight, Search, FileText, PhoneCall, Loader2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const HelpCenter = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  const categories = [
    { id: 'rides', label: 'Ride Issues', icon: AlertCircle, color: 'text-amber-500', route: '/complaint' },
    { id: 'payment', label: 'Payments', icon: FileText, color: 'text-emerald-500', route: '/Report' },
    { id: 'lost', label: 'Lost Items', icon: Package, color: 'text-blue-500', route: '/support/lost-item' },
    { id: 'chat', label: 'Live Support', icon: MessageSquare, color: 'text-purple-500', route: '/support/chat' },
  ];

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-slate-900 pb-32 font-sans">
      <div className="max-w-xl mx-auto p-6 space-y-8">

        <header className="pt-8 space-y-4">
          <h1 className="text-4xl font-black italic tracking-tighter uppercase">Support</h1>
          <div className="relative">
            <Search className="absolute left-5 top-5 text-slate-300" size={20} />
            <input
              placeholder="How can we help?"
              className="w-full bg-white border border-slate-100 p-5 pl-14 rounded-[2rem] shadow-sm font-bold text-sm outline-none focus:ring-2 focus:ring-amber-400 transition-all"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </header>

        {/* QUICK CATEGORIES */}
        <div className="grid grid-cols-2 gap-4">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => navigate(cat.route)}
              className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col items-center gap-3 active:scale-95 transition-all group"
            >
              <div className={`p-4 rounded-2xl bg-slate-50 ${cat.color} group-hover:scale-110 transition-transform`}>
                <cat.icon size={24} />
              </div>
              <span className="text-[11px] font-black uppercase tracking-widest text-slate-600">{cat.label}</span>
            </button>
          ))}
        </div>

        {/* FAQ SECTION */}
        <section className="space-y-4">
          <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-4">Common Questions</h2>
          <div className="bg-white rounded-[2.8rem] shadow-[0_20px_50px_rgba(0,0,0,0.02)] border border-slate-100 overflow-hidden divide-y divide-slate-50">
            <FAQRow title="How to cancel a ride?" onClick={() => navigate('/cancel/help')} />
            {/* <FAQRow title="Refund timeline for failed payments" onClick={() => navigate('/help/refund')} /> */}
            <FAQRow title="Safety features & SOS" onClick={() => navigate('/help/safety')} />
            <FAQRow title="Changing your mobile number" onClick={() => navigate('/help/change-number')} />
            <FAQRow title="How to update profile details?" onClick={() => navigate('/help/profile-update')} />
            <FAQRow title="How to delete my account?" onClick={() => navigate('/help/delete-account')} />

          </div>
        </section>

        {/* CALL SUPPORT CTA */}
        <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white flex items-center justify-between shadow-2xl shadow-slate-200">
          <div className="space-y-1">
            <p className="text-amber-400 text-[10px] font-black uppercase tracking-widest">Emergency?</p>
            <h3 className="text-xl font-black uppercase italic">Call Support Now</h3>
          </div>
          <button className="p-5 bg-amber-500 text-slate-900 rounded-3xl shadow-xl active:scale-90 transition-all">
            <PhoneCall size={24} fill="currentColor" />
          </button>
        </div>

      </div>
    </div>
  );
};

const FAQRow = ({ title, onClick }) => (
  <div
    onClick={onClick}
    className="p-6 flex items-center justify-between group cursor-pointer hover:bg-slate-50 transition-colors"
  >
    <span className="text-sm font-bold text-slate-700">{title}</span>
    <ChevronRight size={18} className="text-slate-200 group-hover:text-slate-400" />
  </div>
);



export default HelpCenter;