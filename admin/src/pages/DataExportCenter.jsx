import React, { useState, useContext } from 'react';
import { motion } from 'framer-motion';
import { AppContext } from '../context/AppContext';
import toast from 'react-hot-toast';
import { 
  Download, Printer, Users, Car, 
  MapPin, IndianRupee, ShieldCheck, 
  Loader2, AlertCircle, TrendingUp 
} from 'lucide-react';

const DataExportCenter = () => {
  const { authAxios } = useContext(AppContext);
  const [loading, setLoading] = useState({});

  // --- ENGINE: CLEAN DATA (Fixes _id_buffer and Coordinates issues) ---
  const processDataForDisplay = (rawData) => {
    if (!rawData || !Array.isArray(rawData)) return [];
    
    return rawData.map((item) => {
      const flatObj = {};
      const flatten = (obj, prefix = '') => {
        for (let key in obj) {
          // Skip sensitive fields
          if (['password', 'otp', 'otpExpires', 'deviceToken', 'currentSessionId', '__v', 'passwordResetToken'].includes(key)) continue;

          let value = obj[key];
          const newKey = prefix ? `${prefix}_${key}` : key;

          // 1. Handle MongoDB IDs (Fixes the _id_buffer issue)
          if (value && typeof value === 'object' && (value._bsontype === 'ObjectID' || value.hasOwnProperty('buffer'))) {
             flatObj[newKey] = value.toString(); 
          } 
          // 2. Handle Arrays (Fixes coordinates/location issue)
          else if (Array.isArray(value)) {
            flatObj[newKey] = value.length > 0 ? value.join(', ') : "N/A";
          }
          // 3. Handle Nested Objects
          else if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
            flatten(value, newKey);
          } 
          // 4. Handle Primitives & Dates
          else {
            flatObj[newKey] = (value === null || value === undefined || value === "") ? "N/A" : 
                             (value instanceof Date ? value.toLocaleString() : value);
          }
        }
      };
      flatten(item);
      return flatObj;
    });
  };

  // --- ACTION: EXCEL DOWNLOAD ---
  const handleExcelDownload = async (type) => {
    const loadingKey = `${type}_excel`;
    setLoading(prev => ({ ...prev, [loadingKey]: true }));
    
    try {
      // Backend should return a Buffer/Blob
      const response = await authAxios.get(`/admin/export-excel?type=${type}`, {
        responseType: 'blob', 
      });

      // Create proper filename
      const dateStr = new Date().toLocaleDateString().replace(/\//g, '-');
      const fileName = `${type.toUpperCase()}_REPORT_${dateStr}.xlsx`;

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success(`${type.toUpperCase()} Exported!`);
    } catch (error) {
      console.error("Download Error:", error);
      toast.error("Export Failed. Ensure backend is running.");
    } finally {
      setLoading(prev => ({ ...prev, [loadingKey]: false }));
    }
  };

  // --- ACTION: PRINT ---
  const handlePrint = async (type, endpoint) => {
    const loadingKey = `${type}_print`;
    setLoading(prev => ({ ...prev, [loadingKey]: true }));
    
    try {
      const { data } = await authAxios.get(endpoint);
      const results = data.riders || data.drivers || data.rides || data.payouts || data.data || [];
      
      if (!results.length) return toast.error("No data found to print");

      const processed = processDataForDisplay(results);
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        toast.error("Pop-up blocked! Please allow pop-ups to print.");
        return;
      }
      
      const html = `
        <html>
          <head>
            <title>Intelligence Report - ${type.toUpperCase()}</title>
            <style>
              body { font-family: 'Inter', sans-serif; padding: 40px; color: #1e293b; }
              h1 { text-transform: uppercase; border-bottom: 4px solid #0f172a; padding-bottom: 10px; font-size: 24px; }
              table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 10px; }
              th, td { border: 1px solid #e2e8f0; padding: 10px; text-align: left; }
              th { background-color: #f8fafc; font-weight: bold; text-transform: uppercase; color: #64748b; }
              .footer { margin-top: 30px; font-size: 10px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 10px; }
            </style>
          </head>
          <body>
            <h1>${type} System Ledger</h1>
            <p>Generated: ${new Date().toLocaleString()}</p>
            <table>
              <thead><tr>${Object.keys(processed[0]).map(k => `<th>${k.replace(/_/g, ' ')}</th>`).join('')}</tr></thead>
              <tbody>
                ${processed.map(row => `<tr>${Object.values(row).map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}
              </tbody>
            </table>
            <div class="footer">Confidential Admin Report - Generated via Intelligence Hub</div>
          </body>
        </html>
      `;
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.print();
    } catch (error) {
      toast.error("Print Error: Data fetch failed");
    } finally {
      setLoading(prev => ({ ...prev, [loadingKey]: false }));
    }
  };

  return (
    <div className="min-h-screen bg-[#F1F5F9] pb-20 font-sans">
      
      {/* Header Banner */}
      <div className="bg-slate-900 pt-16 pb-32 px-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-10 opacity-10">
            <TrendingUp size={200} className="text-white" />
        </div>
        <div className="max-w-7xl mx-auto relative z-10">
          <motion.h1 
            initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-black text-white italic uppercase tracking-tighter"
          >
            Intelligence <span className="text-blue-500">Hub</span>
          </motion.h1>
          <p className="text-slate-400 font-bold text-xs md:text-sm uppercase tracking-[0.4em] mt-3 flex items-center gap-2">
            <ShieldCheck size={18} className="text-emerald-500" /> Secure Data Export Center
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-6 -mt-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
          
          <ExportCard 
            title="Rider Registry" 
            desc="Full database of registered users and platform activity."
            icon={<Users size={28} className="text-blue-500" />}
            loadingExcel={loading.riders_excel}
            loadingPrint={loading.riders_print}
            onExcel={() => handleExcelDownload('riders')}
            onPrint={() => handlePrint('riders', '/admin/riders')}
          />

          <ExportCard 
            title="Captain Ledger" 
            desc="Verified drivers, vehicle documentation, and status."
            icon={<Car size={28} className="text-emerald-500" />}
            loadingExcel={loading.drivers_excel}
            loadingPrint={loading.drivers_print}
            onExcel={() => handleExcelDownload('drivers')}
            onPrint={() => handlePrint('drivers', '/admin/search')}
          />

          <ExportCard 
            title="Mission Logs" 
            desc="Historical trip data including routes and fare breakdowns."
            icon={<MapPin size={28} className="text-orange-500" />}
            loadingExcel={loading.rides_excel}
            loadingPrint={loading.rides_print}
            onExcel={() => handleExcelDownload('rides')}
            onPrint={() => handlePrint('rides', '/admin/ride-history')}
          />

          <ExportCard 
            title="Payout Records" 
            desc="Transaction history, wallet balances, and settlements."
            icon={<IndianRupee size={28} className="text-purple-500" />}
            loadingExcel={loading.payouts_excel}
            loadingPrint={loading.payouts_print}
            onExcel={() => handleExcelDownload('payouts')}
            onPrint={() => handlePrint('payouts', '/admin/financial-report')}
          />

        </div>

        {/* Info Footer */}
        <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
            className="mt-12 bg-white border-l-8 border-slate-900 rounded-3xl p-8 shadow-xl flex flex-col md:flex-row items-center gap-6"
        >
            <div className="bg-slate-100 p-4 rounded-2xl text-slate-900">
                <AlertCircle size={32} />
            </div>
            <div>
                <h4 className="font-black text-slate-900 uppercase italic text-sm tracking-widest">Administrative Compliance</h4>
                <p className="text-slate-500 text-xs font-bold leading-relaxed mt-1">
                    System identifiers (IDs) are sanitized during export. Large datasets may take up to 30 seconds to process. 
                    Ensure your pop-up blocker is disabled for PDF printing.
                </p>
            </div>
        </motion.div>
      </div>
    </div>
  );
};

const ExportCard = ({ title, desc, icon, onExcel, onPrint, loadingExcel, loadingPrint }) => (
  <motion.div 
    whileHover={{ scale: 1.01 }}
    className="bg-white rounded-[2.5rem] p-8 shadow-2xl shadow-slate-200 border border-white group relative overflow-hidden"
  >
    <div className="flex justify-between items-start mb-6">
      <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center transition-colors group-hover:bg-slate-900 group-hover:text-white">
        {icon}
      </div>
      <div className="text-right">
        <h3 className="text-2xl font-black text-slate-800 uppercase italic tracking-tighter">{title}</h3>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">Data Asset</p>
      </div>
    </div>

    <p className="text-slate-500 text-xs font-bold mb-8 leading-relaxed">{desc}</p>

    <div className="grid grid-cols-2 gap-4">
      <button 
        onClick={onExcel}
        disabled={loadingExcel || loadingPrint}
        className="flex items-center justify-center gap-2 bg-slate-900 text-white py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-black active:scale-95 transition-all disabled:opacity-50"
      >
        {loadingExcel ? <Loader2 className="animate-spin" size={16} /> : <Download size={16} />}
        {loadingExcel ? 'Building...' : 'Get Excel'}
      </button>
      
      <button 
        onClick={onPrint}
        disabled={loadingExcel || loadingPrint}
        className="flex items-center justify-center gap-2 bg-slate-100 text-slate-900 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 active:scale-95 transition-all disabled:opacity-50"
      >
        {loadingPrint ? <Loader2 className="animate-spin" size={16} /> : <Printer size={16} />}
        {loadingPrint ? 'Wait...' : 'Print PDF'}
      </button>
    </div>
  </motion.div>
);

export default DataExportCenter;