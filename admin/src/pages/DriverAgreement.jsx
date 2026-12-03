import React, { useState, useRef } from 'react';
import { 
  ShieldCheck, CheckCircle2, Download, Printer, 
  Lock, Fingerprint, AlertTriangle, Scale, Gavel
} from 'lucide-react';

const MasterDriverAgreement = () => {
  const [agreed, setAgreed] = useState(false);
  const [scrolledToBottom, setScrolledToBottom] = useState(false);
  const scrollRef = useRef(null);

  const handleScroll = () => {
    if (scrollRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
      // If user reaches within 100px of bottom
      if (scrollTop + clientHeight >= scrollHeight - 100) {
        setScrolledToBottom(true);
      }
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4 flex justify-center font-sans text-slate-900 selection:bg-amber-100 no-print-bg">
      
      <div className="max-w-5xl w-full">
        
        {/* UI HEADER (HIDDEN ON PRINT) */}
        <div className="flex justify-between items-center mb-6 px-6 no-print bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg text-white">
              <Lock size={18} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest leading-none mb-1">GoSafe Regulatory Division</p>
              <h2 className="text-sm font-bold text-slate-700 uppercase tracking-tighter">Master Compliance Ledger v2026.02</h2>
            </div>
          </div>
          <div className="flex gap-3">
             <button onClick={handlePrint} className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white rounded-lg text-xs font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg active:scale-95">
               <Printer size={16} /> Print Document
             </button>
          </div>
        </div>

        {/* THE OFFICIAL WHITE PAPER */}
        <div 
          id="printable-legal-document"
          className="bg-white shadow-2xl rounded-sm border border-slate-300 relative overflow-hidden flex flex-col print:shadow-none print:border-none print:m-0"
        >
          
          {/* SILVER HOLOGRAPHIC WATERMARK */}
          <div className="absolute inset-0 pointer-events-none opacity-[0.04] select-none z-0 overflow-hidden">
             <div className="absolute inset-0 flex flex-col gap-24 rotate-[-30deg] scale-150">
               {Array.from({length: 40}).map((_, i) => (
                 <div key={i} className="flex gap-24 whitespace-nowrap text-8xl font-black italic uppercase tracking-tighter">
                   GoSafe Verified Official Document Security Ledger Authentic
                 </div>
               ))}
             </div>
          </div>

          {/* MAIN SCROLLABLE LEGAL TEXT */}
          <div 
            ref={scrollRef}
            onScroll={handleScroll}
            className="h-[75vh] overflow-y-auto p-10 md:p-24 relative z-10 print:h-auto print:overflow-visible print:p-0 scrollbar-thin scrollbar-thumb-slate-300"
          >
            {/* LETTERHEAD */}
            <div className="text-center mb-16 border-b-4 border-slate-900 pb-12">
              <div className="flex justify-center mb-4">
                 <ShieldCheck size={60} className="text-slate-900" />
              </div>
              <h1 className="text-4xl font-serif font-black text-slate-900 uppercase tracking-tight leading-tight mb-2">
                Master Driver Service Agreement
              </h1>
              <p className="text-xs font-bold text-slate-400 tracking-[0.5em] uppercase">
                Legal Binding Instrument & Service Contract
              </p>
            </div>

            {/* LEGAL CONTENT BODY */}
            <div className="space-y-12 font-serif text-[15px] leading-[1.8] text-slate-800 text-justify">
              
              <LegalSection num="01" title="DEFINITIONS & INTERPRETATION">
                “Platform” refers to GoSafe and its tech infrastructure. “Partner” refers to the registered Driver. This Agreement is governed by the Indian Contract Act, 1872. All headings are for convenience and do not limit the scope of clauses.
              </LegalSection>

              <LegalSection num="02" title="ACCEPTANCE OF AGREEMENT">
                By clicking “I Agree”, the Partner confirms full legal capacity and acknowledges that ignorance of terms is not a valid defense. Failure to read does not exempt the Partner from total compliance with GoSafe policies.
              </LegalSection>

              <LegalSection num="03" title="INDEPENDENT CONTRACTOR STATUS">
                The Relationship is strictly <strong>Principal-to-Principal</strong>. The Partner is NOT an employee. No claims for Salary, PF, ESIC, Bonus, or Insurance shall be maintainable against the Platform.
              </LegalSection>

              <LegalSection num="04" title="PLATFORM ROLE LIMITATION">
                GoSafe is a technology intermediary only. We do not own vehicles or control driving behavior. Real-world actions are performed solely at the Partner’s own risk and liability.
              </LegalSection>

              <LegalSection num="05" title="DRIVER OBLIGATIONS">
                The Partner must maintain a valid license, commercial vehicle fitness, and insurance. The Platform reserves the right to request document re-verification at any moment.
              </LegalSection>

              <LegalSection num="06" title="PAYMENT, COMMISSION & SETTLEMENT">
                Fares are algorithmically generated. Commission rates may change without prior notice. GoSafe reserves the right to deduct TDS as per Section 194-O before final payout.
              </LegalSection>

              <LegalSection num="07" title="RATINGS & QUALITY CONTROL">
                User ratings are final. The Partner waives the right to challenge reviews. Continuous low ratings (below 4.0) will result in automated system deactivation.
              </LegalSection>

              <LegalSection num="08" title="CANCELLATIONS & PENALTIES">
                Excessive cancellations or ride abandonment will trigger monetary penalties or temporary "Duty Blocks." No compensation is payable for loss of time during such blocks.
              </LegalSection>

              <LegalSection num="09" title="FRAUD & SELF-BOOKING">
                Self-booking, GPS spoofing, or route manipulation is a <strong>Criminal Breach of Trust</strong>. GoSafe will forfeit all earnings and initiate legal proceedings for fraud.
              </LegalSection>

              <LegalSection num="10" title="SAFETY, SOS & SURVEILLANCE">
                The Partner provides irrevocable consent to real-time GPS tracking and audio recording during SOS triggers for the safety of all parties.
              </LegalSection>

              <LegalSection num="11" title="DATA PROTECTION & CONFIDENTIALITY">
  Sharing User details is a punishable offense under the Digital Personal Data Protection Act.
  Partner must treat all User data as strictly confidential.
</LegalSection>


              <LegalSection num="12" title="ACCOUNT SUSPENSION & TERMINATION">
                GoSafe may terminate access without notice based on internal risk analysis or safety complaints. Partner waives the right to explanation or compensation.
              </LegalSection>

              <LegalSection num="13" title="NO GUARANTEE OF CONTINUITY">
                GoSafe does not guarantee minimum income or continued access. The Partner bears all business risks associated with platform dependency.
              </LegalSection>

              <LegalSection num="14" title="PUBLIC COMMUNICATION & DEFAMATION">
                Posting defamatory content against GoSafe on social media or encouraging boycotts will lead to immediate legal action and permanent blacklisting.
              </LegalSection>

              <LegalSection num="15" title="LIMITATION OF LIABILITY">
                GoSafe is not liable for accidents, injuries, or vehicle damage. Total liability shall not exceed the last commission charged to the Partner.
              </LegalSection>

              <LegalSection num="16" title="INDEMNIFICATION">
                Partner agrees to indemnify GoSafe against all claims, losses, or legal costs arising from traffic violations or third-party disputes.
              </LegalSection>

              <LegalSection num="17" title="FORCE MAJEURE">
                GoSafe is not liable for service disruptions caused by natural disasters, internet outages, or government mandates.
              </LegalSection>

              <LegalSection num="18" title="MODIFICATION OF TERMS">
                Terms may change anytime. Continued login constitutes automatic acceptance of updated terms. No separate consent is required.
              </LegalSection>

              <LegalSection num="19" title="GOVERNING LAW & ARBITRATION">
                Governed by Indian Law. Arbitration shall be conducted by a sole arbitrator appointed by the Platform in the company's registered city.
              </LegalSection>

              <LegalSection num="20" title="FINAL ACKNOWLEDGEMENT">
                By clicking “I Agree”, the Partner confirms voluntary consent and no future objection to any clause stated in this Master Service Agreement.
              </LegalSection>

              {/* SIGNATURE SECTION */}
              <div className="mt-24 pt-16 border-t-2 border-slate-900 border-dashed relative">
                <Fingerprint size={100} className="absolute right-0 top-10 text-slate-100 opacity-60" />
                <div className="grid grid-cols-2 gap-10 text-left">
                  <div className="space-y-4">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest leading-none">Partner Digital Signature</p>
                    <div className="h-16 flex items-end border-b-2 border-slate-900 pb-2">
                      {agreed ? (
                        <span className="font-serif text-2xl italic font-black text-slate-900 tracking-tighter">
                          Digitally Signed & Verified
                        </span>
                      ) : (
                        <span className="text-slate-200 text-xs font-bold uppercase tracking-[0.4em]">Awaiting Consent</span>
                      )}
                    </div>
                  </div>
                  <div className="space-y-4">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest leading-none">Agreement Date</p>
                    <div className="h-16 flex items-end border-b-2 border-slate-900 pb-2 font-mono text-xl text-slate-800">
                      {new Date().toLocaleDateString('en-GB')}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ACTION BAR (HIDDEN ON PRINT) */}
          <div className="bg-white border-t border-slate-100 p-10 z-20 no-print shadow-[0_-20px_50px_rgba(0,0,0,0.05)]">
            <div className="max-w-2xl mx-auto flex flex-col gap-8">
              {!scrolledToBottom && (
                <div className="flex justify-center items-center gap-3 text-blue-600 bg-blue-50 py-3 px-6 rounded-xl text-xs font-black uppercase tracking-widest self-center animate-bounce border border-blue-100">
                  <AlertTriangle size={16}/> Scroll to the bottom to verify all 20 sections
                </div>
              )}

              <label className={`flex items-start gap-5 p-6 rounded-2xl transition-all cursor-pointer border-2 ${agreed ? 'bg-slate-900 border-slate-900 text-white shadow-xl' : 'bg-white border-slate-200 hover:border-slate-400'}`}>
                <input 
                  type="checkbox" 
                  disabled={!scrolledToBottom}
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="w-7 h-7 rounded border-slate-300 text-blue-600 focus:ring-0 mt-1 cursor-pointer disabled:cursor-not-allowed"
                />
                <div className="flex-1 text-left">
                  <span className={`text-sm font-black uppercase tracking-tight ${!scrolledToBottom ? 'text-slate-300' : ''}`}>
                    I ACCEPT ALL MASTER TERMS & CONDITIONS
                  </span>
                  <p className={`text-[11px] leading-relaxed mt-1 ${agreed ? 'text-slate-400' : 'text-slate-500'}`}>
                    This constitutes a binding legal signature. I am fully responsible for following all platform safety and conduct rules.
                  </p>
                </div>
              </label>

              <div className="flex gap-4">
                <button 
                  disabled={!agreed}
                  className={`flex-[3] py-6 rounded-xl font-black uppercase tracking-[0.3em] text-sm transition-all active:scale-[0.98] ${
                    agreed 
                    ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-200' 
                    : 'bg-slate-100 text-slate-300 cursor-not-allowed'
                  }`}
                >
                  Confirm Registration
                </button>
                <button onClick={handlePrint} className="flex-1 bg-white border-2 border-slate-900 flex items-center justify-center text-slate-900 hover:bg-slate-50 transition-all rounded-xl">
                  <Download size={24} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          /* Hide all external UI components of the Admin Dashboard */
          .no-print, header, nav, footer, aside, button, .action-bar {
            display: none !important;
          }

          /* Force background to be white */
          body, .no-print-bg {
            background: white !important;
            padding: 0 !important;
            margin: 0 !important;
          }

          /* Expand the document scroll area for printing */
          #printable-legal-document {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: auto;
            border: none !important;
            box-shadow: none !important;
          }

          .h-\[75vh\] {
            height: auto !important;
            overflow: visible !important;
            padding: 0 !important;
          }

          .p-10, .md\\:p-24 {
            padding: 20px !important;
          }
        }

        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
      `}} />
    </div>
  );
};

const LegalSection = ({ num, title, children }) => (
  <div className="relative pl-20 break-inside-avoid">
    <span className="absolute left-0 top-0 font-serif font-black text-slate-100 text-5xl leading-none select-none">
      {num}
    </span>
    <div className="relative z-10">
      <h4 className="text-xl font-black text-slate-900 mb-3 tracking-tighter uppercase underline decoration-blue-500/20 underline-offset-8 decoration-4">
        {title}
      </h4>
      <div className="text-slate-700">
        {children}
      </div>
    </div>
  </div>
);

export default MasterDriverAgreement;