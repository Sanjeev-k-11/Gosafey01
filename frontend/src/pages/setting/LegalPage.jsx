import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const LegalPage = ({ title, children }) => {
    const navigate = useNavigate();
    return (
        <div className="min-h-screen bg-[#F8FAFC] p-6 pb-20">
            <div className="max-w-3xl mx-auto space-y-8 mt-10">
                {/* Header */}
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate(-1)} className="p-3 bg-white rounded-2xl shadow-sm hover:bg-slate-50 transition-all">
                        <ArrowLeft size={20} className="text-slate-900" />
                    </button>
                    <h1 className="text-2xl font-black text-slate-900">{title}</h1>
                </div>

                {/* Content Card */}
                <div className="bg-white rounded-[2.5rem] p-8 md:p-12 shadow-sm border border-slate-100 text-slate-600 leading-relaxed space-y-6 overflow-hidden relative">
                    {children}
                </div>
                
                <p className="text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    Last Updated: January 2026 • © YourApp Name
                </p>
            </div>
        </div>
    );
};

export default LegalPage;