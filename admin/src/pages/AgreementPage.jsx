import React, { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { 
  ShieldCheck, 
  Printer, 
  FileText, 
  CheckCircle, 
  Clock, 
  Globe, 
  User, 
  AlertCircle,
  Phone,
  Hash
} from 'lucide-react';

const AgreementPage = () => {
  const location = useLocation();
  
  // Extract params from URL
  const queryParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  
  const auditData = {
    name: queryParams.get('name') || "Unauthorized Access",
    id: queryParams.get('id') || "N/A", // New field
    phone: queryParams.get('phone') || "N/A", // New field
    date: queryParams.get('date') ? new Date(queryParams.get('date')).toLocaleString() : "N/A",
    ip: queryParams.get('ip') || "Unknown",
    adminView: queryParams.get('adminView') === 'true',
    version: "v2026.02"
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#F1F5F9] py-12 px-4 sm:px-6 lg:px-8 font-serif print:bg-white print:p-0 w-full overflow-x-hidden">
      
      {/* 
         CRITICAL: Global CSS to hide any external components (Navbar/Sidebar) 
         that are not part of this file during print.
      */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          /* Hide Navbar, Sidebar, or any common headers by class or tag */
          nav, header, aside, .navbar, .sidebar { display: none !important; }
          body { background: white !important; }
          .min-h-screen { padding: 0 !important; margin: 0 !important; }
        }
      `}} />

      {/* Admin Floating Banner */}
      {auditData.adminView && (
        <div className="max-w-4xl mx-auto mb-6 bg-slate-900 text-amber-400 p-4 rounded-2xl flex items-center justify-between shadow-2xl border border-amber-500/30 print:hidden">
          <div className="flex items-center gap-3">
            <ShieldCheck size={24} />
            <span className="text-xs font-black uppercase tracking-widest">
              Security Audit Mode: Viewing Certified Signature for {auditData.name}
            </span>
          </div>
          <button 
            onClick={handlePrint}
            className="flex items-center gap-2 bg-amber-500 text-slate-950 px-4 py-2 rounded-xl text-xs font-black hover:bg-amber-400 transition-all"
          >
            <Printer size={16} /> Print for Records
          </button>
        </div>
      )}

      {/* Main Document Container */}
      <div className="max-w-4xl mx-auto bg-white shadow-[0_0_50px_rgba(0,0,0,0.05)] rounded-[2.5rem] overflow-hidden border border-slate-200 print:shadow-none print:border-none print:rounded-none">
        
        {/* Document Header */}
        <div className="p-12 border-b-4 border-slate-950 flex flex-col md:flex-row justify-between items-start gap-8 bg-slate-50/50">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 bg-slate-950 rounded-xl flex items-center justify-center">
                <FileText className="text-amber-500" size={24} />
              </div>
              <h1 className="text-2xl font-black text-slate-950 uppercase tracking-tighter italic">
                Master Service <span className="text-amber-500">Agreement</span>
              </h1>
            </div>
            <p className="text-slate-400 text-[10px] font-sans font-bold uppercase tracking-[0.3em]">
              Document Ref: FLEET-MSA-{auditData.version}-CERT
            </p>
          </div>
          
          <div className="text-right flex flex-col items-end">
            <div className="flex items-center gap-2 bg-emerald-50 text-emerald-600 px-4 py-2 rounded-full border border-emerald-100 mb-2">
              <CheckCircle size={16} />
              <span className="text-[10px] font-black uppercase tracking-widest font-sans">Electronically Signed</span>
            </div>
            <p className="text-slate-400 text-[9px] font-sans uppercase font-bold tracking-widest">
              Certified Legal Document
            </p>
          </div>
        </div>

        {/* Legal Content */}
        <div className="p-12 text-slate-700 leading-relaxed text-sm space-y-8 print:p-8">
          
          <section>
            <h2 className="text-slate-950 font-black uppercase text-xs mb-4 flex items-center gap-2 font-sans tracking-widest">
              <span className="text-amber-500 font-black">01.</span> Scope of Partnership
            </h2>
            <p>
              This Master Service Agreement ("Agreement") governs the relationship between the Independent 
              Service Provider (hereinafter referred to as "Captain" or "{auditData.name}") and the Platform. 
              By accessing the platform and accepting rides, the Captain acknowledges that they are an 
              Independent Contractor and not an employee of the platform.
            </p>
          </section>

          <section>
            <h2 className="text-slate-950 font-black uppercase text-xs mb-4 flex items-center gap-2 font-sans tracking-widest">
              <span className="text-amber-500 font-black">02.</span> Vehicle Compliance & Conduct
            </h2>
            <p>
              The Captain agrees to maintain their vehicle in accordance with local safety regulations and 
              platform standards. Any failure to maintain insurance, a valid driving license, or 
              professional conduct may result in immediate revocation of platform access.
            </p>
          </section>

          <section>
            <h2 className="text-slate-950 font-black uppercase text-xs mb-4 flex items-center gap-2 font-sans tracking-widest">
              <span className="text-amber-500 font-black">03.</span> Fees and Commission
            </h2>
            <p>
              The platform reserves the right to charge a technology service fee (commission) for every 
              successfully completed trip. Current rates are managed dynamically via the Admin Dashboard. 
              Captain's earnings after commission will be settled into the wallet balance provided 
              within the platform interface.
            </p>
          </section>

          <section>
            <h2 className="text-slate-950 font-black uppercase text-xs mb-4 flex items-center gap-2 font-sans tracking-widest">
              <span className="text-amber-500 font-black">04.</span> Termination Clause
            </h2>
            <p>
              Either party may terminate this agreement at any time. The platform reserves the right to 
              restrict, block, or delete the Captain's account in cases of fraudulent activity, 
              safety violations, or inactivity exceeding 30 days.
            </p>
          </section>

          {/* Signature Box (Visual Representation of Digital Signing) */}
          <div className="mt-16 pt-12 border-t-2 border-slate-100">
            <div className="bg-slate-50 rounded-[2rem] p-10 border border-slate-200 relative overflow-hidden">
              
              {/* Watermark */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-[-15deg] opacity-[0.03] select-none pointer-events-none">
                <span className="text-[120px] font-black uppercase leading-none">Verified</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-12 relative z-10">
                
                {/* Visual "Ink" Signature */}
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 mb-8 font-sans">
                    Digital Handshake Authorization
                  </p>
                  <div className="mb-2">
                    <span className="font-serif italic text-4xl text-slate-900 border-b-2 border-slate-900 pb-2 inline-block min-w-[200px]">
                      {auditData.name}
                    </span>
                  </div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600 font-sans flex items-center gap-2">
                    Signed via Mobile Verification <CheckCircle size={14} />
                  </p>
                </div>

                {/* Audit Trail (Expanded Data Table) */}
                <div className="bg-white/80 p-6 rounded-2xl border border-slate-200 space-y-3 font-sans shadow-sm">
                  <div className="flex items-center justify-between gap-4 pb-2 border-b border-slate-100">
                    <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase">
                      <User size={12} className="text-amber-500" /> Identity
                    </div>
                    <span className="text-[10px] font-bold text-slate-950 uppercase">{auditData.name}</span>
                  </div>

                  <div className="flex items-center justify-between gap-4 pb-2 border-b border-slate-100">
                    <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase">
                      <Hash size={12} className="text-amber-500" /> Platform ID
                    </div>
                    <span className="text-[10px] font-mono font-bold text-slate-950">{auditData.id}</span>
                  </div>

                  <div className="flex items-center justify-between gap-4 pb-2 border-b border-slate-100">
                    <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase">
                      <Phone size={12} className="text-amber-500" /> Mobile Contact
                    </div>
                    <span className="text-[10px] font-bold text-slate-950">+{auditData.phone}</span>
                  </div>

                  <div className="flex items-center justify-between gap-4 pb-2 border-b border-slate-100">
                    <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase">
                      <Clock size={12} className="text-amber-500" /> Timestamp
                    </div>
                    <span className="text-[10px] font-bold text-slate-950">{auditData.date}</span>
                  </div>
                  
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase">
                      <Globe size={12} className="text-amber-500" /> Network IP
                    </div>
                    <span className="text-[10px] font-mono font-bold text-slate-950">{auditData.ip}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3 mt-8 p-6 bg-amber-50/50 rounded-2xl border border-amber-100 font-sans">
            <AlertCircle size={20} className="text-amber-500 shrink-0" />
            <p className="text-[9px] text-slate-500 leading-relaxed font-bold uppercase tracking-widest">
              Disclaimer: This is an automatically generated audit certificate. The signature displayed above 
              represents a legally binding acceptance through the platform's authentication gateway. 
              The ID, Mobile, IP address and timestamp serve as forensic evidence of contract execution.
            </p>
          </div>
        </div>

        {/* Footer Area */}
        <div className="bg-slate-950 p-6 text-center">
          <p className="text-[8px] font-black uppercase tracking-[0.5em] text-slate-500">
            End of Certified Master Service Agreement Document
          </p>
        </div>
      </div>
    </div>
  );
};

export default AgreementPage;