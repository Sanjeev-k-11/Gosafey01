import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../../context/AppContext';
import { 
  Calendar, CheckCircle, XCircle, Clock, 
  ChevronLeft, ChevronRight, DollarSign, Search, Filter,
  Download, Coffee, Users, Activity, AlertCircle, FileText
} from 'lucide-react';
import { toast } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';

const StaffAttendance = () => {
  const { authAxios } = useContext(AppContext);
  const [staff, setStaff] = useState([]);
  const [summary, setSummary] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedDept, setSelectedDept] = useState("all");
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("mark");  

  useEffect(() => {
    if (view === "mark") fetchStaffForAttendance();
    else fetchMonthlySummary();
  }, [selectedDate, selectedDept, view]);

  const fetchStaffForAttendance = async () => {
    try {
      setLoading(true);
      const res = await authAxios.get('/staffro/all');
      let filtered = res.data.data;
      if (selectedDept !== "all") filtered = filtered.filter(s => s.department === selectedDept);
      setStaff(filtered);
    } catch (err) { toast.error("Registry Sync Failed"); }
    finally { setLoading(false); }
  };

  const fetchMonthlySummary = async () => {
    try {
      setLoading(true);
      const dateObj = new Date(selectedDate);
      const res = await authAxios.get(`/staffro/attendance/monthly?month=${dateObj.getMonth() + 1}&year=${dateObj.getFullYear()}&department=${selectedDept}`);
      setSummary(res.data.data);
    } catch (err) { toast.error("Report Generation Failed"); }
    finally { setLoading(false); }
  };

  const handleMark = async (staffId, status) => {
    try {
      const res = await authAxios.post('/staffro/attendance/mark', {
        staffId,
        date: selectedDate,
        status
      });
      if (res.data.success) {
        toast.success(`Marked ${status.toUpperCase()}`, { autoClose: 500 });
        setStaff(prev => prev.map(s => s._id === staffId ? { ...s, todayStatus: status } : s));
      }
    } catch (err) { toast.error("Protocol Failed"); }
  };

  const exportToCSV = () => {
    if (summary.length === 0) return toast.error("No data to export");
    const headers = ["Employee ID,Name,Department,Presents,Absents,Leaves,Deduction,Net Salary\n"];
    const rows = summary.map(row => 
      `${row.employeeId},${row.name},${row.department},${row.presents},${row.absents},${row.leaves},${row.deduction},${row.netSalary}`
    ).join("\n");
    
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', `Attendance_Report_${selectedDate}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pt-32 pb-10 px-4 md:px-10 font-sans">
      <div className="max-w-[1600px] mx-auto">
        
        {/* --- TOP HUD --- */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-12 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-1 bg-blue-600 rounded-full"></div>
              <p className="text-[10px] font-black uppercase tracking-[0.5em] text-slate-400">Security & Personnel Logs</p>
            </div>
            <h1 className="text-5xl md:text-7xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">
              Duty <span className="text-blue-600">Nodes</span>
            </h1>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="flex bg-white p-2 rounded-[2rem] shadow-xl shadow-slate-200/50 border border-white">
              <ViewBtn active={view === 'mark'} label="Daily Marking" onClick={() => setView('mark')} />
              <ViewBtn active={view === 'report'} label="Payout Analytics" onClick={() => setView('report')} />
            </div>
            {view === 'report' && (
              <button onClick={exportToCSV} className="bg-green-600 text-white px-8 py-5 rounded-[2rem] font-black text-xs uppercase tracking-widest hover:bg-slate-900 transition-all shadow-xl flex items-center gap-3">
                <Download size={18} /> Export CSV
              </button>
            )}
          </div>
        </div>

        {/* --- STATS HUD --- */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <StatBox label="Total Personnel" value={staff.length} icon={<Users className="text-blue-600"/>} />
          <StatBox label="Marked Today" value={staff.filter(s => s.todayStatus).length} icon={<Activity className="text-green-600"/>} />
          <StatBox label="Pending Mark" value={staff.filter(s => !s.todayStatus).length} icon={<AlertCircle className="text-amber-500"/>} />
          <div className="bg-slate-900 p-6 rounded-[2.5rem] flex flex-col justify-center">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Protocol Date</p>
            <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="bg-transparent text-white font-black text-lg outline-none cursor-pointer mt-1" />
          </div>
        </div>

        {/* --- FILTERS --- */}
        <div className="bg-white p-3 rounded-[2.5rem] shadow-sm border border-slate-100 mb-10 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
            <input type="text" placeholder="Search Identity..." className="w-full bg-slate-50 border-none rounded-[1.8rem] py-5 pl-16 pr-6 text-sm font-bold outline-none" />
          </div>
          <select value={selectedDept} onChange={(e) => setSelectedDept(e.target.value)} className="bg-slate-50 text-slate-500 px-10 py-5 rounded-[1.8rem] font-black text-[10px] uppercase tracking-widest outline-none appearance-none cursor-pointer">
            <option value="all">All Units</option>
            {["HR", "Operations", "Support", "Finance", "Technical"].map(d => <option key={d} value={d}>{d} Unit</option>)}
          </select>
        </div>

        {/* --- DATA GRID --- */}
        <AnimatePresence mode="wait">
          {view === "mark" ? (
            <motion.div 
              key="mark" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6"
            >
              {staff.map((person) => (
                <AttendanceNode key={person._id} person={person} onMark={handleMark} />
              ))}
            </motion.div>
          ) : (
            <motion.div 
              key="report" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-[4rem] overflow-hidden shadow-2xl shadow-slate-200/60 border border-white"
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-slate-400 border-b border-slate-100">
                    <tr>
                      <th className="p-10 text-[10px] font-black uppercase tracking-widest">Identity Node</th>
                      <th className="p-10 text-[10px] font-black uppercase tracking-widest text-center">Presents</th>
                      <th className="p-10 text-[10px] font-black uppercase tracking-widest text-center text-amber-500">Leaves</th>
                      <th className="p-10 text-[10px] font-black uppercase tracking-widest text-center text-red-500">Deduction</th>
                      <th className="p-10 text-[10px] font-black uppercase tracking-widest text-right">Net Payout</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {summary.map((row) => (
                      <tr key={row._id} className="hover:bg-slate-50/50 transition-colors group">
                        <td className="p-10">
                          <div className="flex items-center gap-5">
                            <div className="w-12 h-12 bg-slate-100 rounded-2xl overflow-hidden border-2 border-white shadow-sm">
                                <img src={row.profileImage || 'https://via.placeholder.com/150'} className="w-full h-full object-cover" />
                            </div>
                            <div>
                                <p className="font-black text-slate-900 uppercase tracking-tight text-lg leading-none">{row.name}</p>
                                <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">{row.department} Unit</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-10 text-center font-black text-xl text-blue-600">{row.presents}</td>
                        <td className="p-10 text-center font-black text-xl text-amber-500">{row.leaves}</td>
                        <td className="p-10 text-center font-black text-xl text-red-600 italic">₹ {row.deduction}</td>
                        <td className="p-10 text-right">
                          <p className="text-2xl font-black text-slate-900 tracking-tighter">₹ {row.netSalary.toLocaleString()}</p>
                          <p className="text-[9px] font-black text-green-500 uppercase tracking-widest mt-1">Ready for Disbursement</p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

/* --- SUB-COMPONENTS --- */

const ViewBtn = ({ active, label, onClick }) => (
  <button onClick={onClick} className={`px-10 py-4 rounded-[1.5rem] font-black text-[11px] uppercase tracking-widest transition-all ${active ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'text-slate-400 hover:text-slate-900'}`}>
    {label}
  </button>
);

const StatBox = ({ label, value, icon }) => (
  <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm">
    <div className="flex items-center gap-3 mb-2">
      <div className="p-2 bg-slate-50 rounded-xl">{icon}</div>
      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
    </div>
    <p className="text-3xl font-black text-slate-900 tracking-tighter">{value}</p>
  </div>
);

const AttendanceNode = ({ person, onMark }) => {
  const isPresent = person.todayStatus === 'present';
  const isAbsent = person.todayStatus === 'absent';
  const isLeave = person.todayStatus === 'leave';

  return (
    <motion.div 
      layout
      className={`bg-white p-8 rounded-[3.5rem] border-2 transition-all group relative overflow-hidden ${
        isPresent ? 'border-green-100 shadow-xl shadow-green-50' : 
        isAbsent ? 'border-red-100 shadow-xl shadow-red-50' : 
        isLeave ? 'border-amber-100 shadow-xl shadow-amber-50' : 'border-slate-50 shadow-sm'
      }`}
    >
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-5">
          <div className="relative">
            <img src={person.profileImage} className={`w-16 h-16 rounded-[1.8rem] object-cover border-4 border-white shadow-md transition-all ${!person.todayStatus && 'grayscale'}`} />
            {person.todayStatus && (
                <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full border-4 border-white ${isPresent ? 'bg-green-500' : isAbsent ? 'bg-red-500' : 'bg-amber-400'}`} />
            )}
          </div>
          <div>
            <h3 className="text-xl font-black text-slate-900 uppercase tracking-tighter leading-none">{person.name}</h3>
            <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">{person.employeeId}</p>
          </div>
        </div>
        <div className="text-right">
            <p className="text-[9px] font-black text-blue-600 bg-blue-50 px-3 py-1 rounded-lg uppercase">{person.department}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <MarkAction active={isPresent} color="bg-green-500" label="Present" icon={<CheckCircle size={20}/>} onClick={() => onMark(person._id, 'present')} />
        <MarkAction active={isAbsent} color="bg-red-500" label="Absent" icon={<XCircle size={20}/>} onClick={() => onMark(person._id, 'absent')} />
        <MarkAction active={isLeave} color="bg-amber-400" label="Leave" icon={<Coffee size={20}/>} onClick={() => onMark(person._id, 'leave')} />
      </div>

      {person.todayStatus && (
          <div className="mt-6 pt-6 border-t border-slate-50 flex items-center justify-between">
              <span className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">Timestamp Logged</span>
              <Clock size={14} className="text-slate-300" />
          </div>
      )}
    </motion.div>
  );
};

const MarkAction = ({ active, color, label, icon, onClick }) => (
  <button 
    onClick={onClick}
    className={`flex flex-col items-center gap-2 p-5 rounded-[2rem] transition-all ${
      active ? `${color} text-white shadow-lg` : 'bg-slate-50 text-slate-300 hover:bg-slate-100 hover:text-slate-500'
    }`}
  >
    {icon}
    <span className="text-[8px] font-black uppercase tracking-widest">{label}</span>
  </button>
);

export default StaffAttendance;