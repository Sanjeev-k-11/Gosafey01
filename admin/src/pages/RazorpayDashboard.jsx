import React, { useEffect, useState, useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { 
  ShieldCheck, Wallet, ArrowDownLeft, RefreshCcw, 
  CreditCard, Landmark, History, Search, X, Eye, 
  ChevronRight, Calendar, User, Hash
} from 'lucide-react';

const RazorpayDashboard = () => {
  const { authAxios } = useContext(AppContext);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('transactions'); // Default to transactions
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedItem, setSelectedItem] = useState(null); // For Detail Modal

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      // Sending limit 100 to backend
      const res = await authAxios.get('/admin/razorpay-stats?limit=100');
      if (res.data.success) setData(res.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  // Generic Filter Logic for Search
  const getFilteredData = (list) => {
    if (!list) return [];
    return list.filter(item => {
      const searchStr = searchTerm.toLowerCase();
      return (
        item.id?.toLowerCase().includes(searchStr) ||
        item._id?.toLowerCase().includes(searchStr) ||
        item.userId?.fullName?.toLowerCase().includes(searchStr) ||
        item.driverId?.fullName?.toLowerCase().includes(searchStr) ||
        item.userId?.phone?.includes(searchStr) ||
        item.driverId?.phone?.includes(searchStr) ||
        item.amount?.toString().includes(searchStr)
      );
    });
  };

  if (loading) return (
    <div className="h-screen w-full flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs font-black uppercase tracking-widest text-slate-400">Decrypting Financial Gateway...</p>
        </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-4 md:p-10 font-sans pb-20">
      <div className="max-w-7xl mx-auto">
        
        {/* HEADER */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
          <div>
            <div className="flex items-center gap-2 text-indigo-600 mb-1">
              <ShieldCheck size={18} />
              <span className="text-[10px] font-black uppercase tracking-[0.3em]">Authorized Personnel Only</span>
            </div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tighter">Razorpay Master Node</h1>
          </div>
          <button onClick={fetchStats} className="bg-white border border-slate-200 px-6 py-3 rounded-2xl flex items-center gap-2 text-sm font-bold hover:bg-slate-50 transition-all shadow-sm">
            <RefreshCcw size={16} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
        </div>

        {/* KPI CARDS */}
        {!data ? (
          <div className="p-12 text-center text-slate-400 font-bold">Failed to load Razorpay stats. Click Refresh to retry.</div>
        ) : (
        <>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <StatCard title="Standard Balance" val={`₹${data.live.balance}`} icon={<Wallet />} color="text-indigo-600" bg="bg-indigo-50" />
          <StatCard title="Today's Collection" val={`₹${data.db.todayInflow}`} sub={`${data.db.todayCount} Success`} icon={<ArrowDownLeft />} color="text-emerald-600" bg="bg-emerald-50" />
          <StatCard title="Volume (100 Txns)" val={`₹${data.db.transactions.reduce((a,b)=>a+b.amount,0)}`} icon={<CreditCard />} color="text-blue-600" bg="bg-blue-50" />
          <StatCard title="Ready for Payout" val={`₹${data.live.settlements.filter(s => s.status === 'created').reduce((acc, curr) => acc + curr.amount/100, 0)}`} icon={<Landmark />} color="text-orange-600" bg="bg-orange-50" />
        </div>

        {/* SEARCH & TABS BAR */}
        <div className="bg-white p-2 rounded-[2rem] shadow-sm border border-slate-100 mb-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex gap-1 overflow-x-auto w-full md:w-auto p-1">
                {['transactions', 'settlements', 'refunds'].map(tab => (
                    <button 
                        key={tab} 
                        onClick={() => setActiveTab(tab)}
                        className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === tab ? 'bg-slate-900 text-white shadow-lg' : 'bg-transparent text-slate-400 hover:bg-slate-50'}`}
                    >
                        {tab}
                    </button>
                ))}
            </div>
            <div className="relative w-full md:w-96 mr-2">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input 
                    type="text" 
                    placeholder="Search ID, Name, Phone or Amount..." 
                    className="w-full pl-12 pr-4 py-3 bg-slate-50 border-none rounded-xl text-xs font-bold focus:ring-2 ring-indigo-500 transition-all"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
        </div>

        {/* DATA TABLE */}
        <div className="bg-white border border-slate-100 rounded-[2.5rem] overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50/50 border-b border-slate-100">
                    <tr>
                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase">Entity Details</th>
                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase">Financials</th>
                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase">Status</th>
                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase">Timestamp</th>
                        <th className="px-8 py-5"></th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                    {activeTab === 'transactions' && getFilteredData(data.db.transactions).map((t) => (
                        <DataRow 
                            key={t._id} 
                            id={t._id} 
                            title={t.userId?.fullName || t.driverId?.fullName || 'System User'} 
                            sub={t.userId?.phone || t.driverId?.phone || 'N/A'}  
                            amount={t.amount} 
                            status="completed" 
                            date={t.createdAt} 
                            onClick={() => setSelectedItem({ ...t, type: 'Transaction' })}
                        />
                    ))}
                    {activeTab === 'settlements' && getFilteredData(data.live.settlements).map((s) => (
                        <DataRow 
                            key={s.id} 
                            id={s.id} 
                            title="Settlement to Bank" 
                            sub={s.id} 
                            amount={s.amount / 100} 
                            status={s.status} 
                            date={new Date(s.created_at * 1000)} 
                            onClick={() => setSelectedItem({ ...s, type: 'Settlement' })}
                        />
                    ))}
                    {activeTab === 'refunds' && getFilteredData(data.db.refunds).map((r) => (
                        <DataRow 
                            key={r._id} 
                            id={r._id} 
                            title={r.userId?.fullName || 'User'} 
                            sub={r.reason} 
                            amount={r.amount} 
                            status={r.status} 
                            date={r.createdAt} 
                            onClick={() => setSelectedItem({ ...r, type: 'Refund' })}
                        />
                    ))}
                </tbody>
            </table>
            {getFilteredData(data.db[activeTab] || data.live[activeTab]).length === 0 && (
                <div className="p-20 text-center">
                    <Search size={40} className="mx-auto text-slate-200 mb-4" />
                    <p className="text-xs font-black text-slate-400 uppercase">No matching records found</p>
                </div>
            )}
        </div>

        {/* DETAIL MODAL */}
        {selectedItem && (
            <DetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />
        )}
        </>
        )}

      </div>
    </div>
  );
};

// --- SUB COMPONENTS ---

const DataRow = ({ id, title, sub, amount, status, date, onClick }) => (
    <tr 
        onClick={onClick}
        className="hover:bg-indigo-50/30 transition-colors cursor-pointer group"
    >
        <td className="px-8 py-5">
            <div className="text-sm font-black text-slate-900 group-hover:text-indigo-600 transition-colors">{title}</div>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{sub}</div>
        </td>
        <td className="px-8 py-5 font-black text-slate-900">₹{amount.toLocaleString()}</td>
        <td className="px-8 py-5">
            <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${status === 'processed' || status === 'completed' ? 'bg-emerald-100 text-emerald-600' : 'bg-orange-100 text-orange-600'}`}>
                {status}
            </span>
        </td>
        <td className="px-8 py-5 text-[11px] text-slate-500 font-bold">
            {new Date(date).toLocaleString('en-IN', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' })}
        </td>
        <td className="px-8 py-5 text-right">
            <ChevronRight size={18} className="text-slate-200 group-hover:text-indigo-400 transition-all group-hover:translate-x-1" />
        </td>
    </tr>
);

const DetailModal = ({ item, onClose }) => (
    <div className="fixed inset-0 z-[999] flex items-center justify-end bg-slate-900/60 backdrop-blur-sm p-4">
        <div className="w-full max-w-lg bg-white h-full rounded-[3rem] shadow-2xl overflow-hidden flex flex-col animate-in slide-in-from-right duration-300">
            {/* Modal Header */}
            <div className="p-8 bg-slate-900 text-white flex justify-between items-center">
                <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.4em] text-indigo-400 mb-1">{item.type} Details</p>
                    <h2 className="text-2xl font-black tracking-tighter">Audit View</h2>
                </div>
                <button onClick={onClose} className="w-12 h-12 bg-white/10 hover:bg-white/20 rounded-2xl flex items-center justify-center transition-all">
                    <X size={20} />
                </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-8 space-y-8">
                <div className="flex items-center justify-center py-10 bg-slate-50 rounded-[2.5rem] border border-dashed border-slate-200">
                    <div className="text-center">
                        <p className="text-[10px] font-black text-slate-400 uppercase mb-2">Total Amount</p>
                        <h3 className="text-5xl font-black italic tracking-tighter text-slate-900">
                            ₹{item.entity === 'settlement' ? (item.amount / 100) : item.amount}
                        </h3>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                    <DetailItem icon={<Hash size={14}/>} label="Reference ID" value={item.id || item._id} isCopy />
                    <DetailItem icon={<User size={14}/>} label="Entity Name" value={item.userId?.fullName || item.driverId?.fullName || 'Razorpay System'} />
                    <DetailItem icon={<Landmark size={14}/>} label="Payment Method" value={item.paymentMethod || item.method || 'Standard Settlement'} />
                    <DetailItem icon={<Calendar size={14}/>} label="Created At" value={new Date(item.createdAt || item.created_at * 1000).toLocaleString()} />
                    <DetailItem icon={<ShieldCheck size={14}/>} label="Gateway Status" value={item.status} color="text-emerald-600" />
                    
                    {item.razorpay_payment_id && <DetailItem label="Gateway Payment ID" value={item.razorpay_payment_id} isCopy />}
                    {item.reason && <DetailItem label="Refund Reason" value={item.reason} />}
                </div>

                {/* Raw JSON for High Security Audit */}
                <div className="mt-6">
                    <p className="text-[10px] font-black text-slate-400 uppercase mb-3 ml-2">Secure Raw Metadata</p>
                    <div className="bg-slate-900 p-6 rounded-3xl overflow-x-auto">
                        <pre className="text-[10px] font-mono text-indigo-300">
                            {JSON.stringify(item, null, 2)}
                        </pre>
                    </div>
                </div>
            </div>

            <div className="p-8 border-t border-slate-100">
                <button onClick={onClose} className="w-full py-4 bg-slate-100 hover:bg-slate-200 rounded-2xl text-xs font-black uppercase transition-all">
                    Close Audit
                </button>
            </div>
        </div>
    </div>
);

const DetailItem = ({ label, value, icon, isCopy, color="text-slate-900" }) => (
    <div className="flex items-center justify-between p-4 bg-white border border-slate-100 rounded-2xl">
        <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-slate-50 text-slate-400 rounded-lg flex items-center justify-center">
                {icon}
            </div>
            <div>
                <p className="text-[9px] font-black text-slate-400 uppercase">{label}</p>
                <p className={`text-xs font-bold truncate max-w-[200px] ${color}`}>{value || 'N/A'}</p>
            </div>
        </div>
        {isCopy && (
            <button 
                onClick={() => {navigator.clipboard.writeText(value); alert('Copied ID')}}
                className="text-[9px] font-black text-indigo-600 uppercase bg-indigo-50 px-3 py-1 rounded-md"
            >
                Copy
            </button>
        )}
    </div>
);

const StatCard = ({ title, val, sub, icon, color, bg }) => (
  <div className="bg-white border border-slate-100 p-6 rounded-[2rem] shadow-sm hover:shadow-md transition-all">
    <div className={`w-10 h-10 ${bg} ${color} rounded-xl flex items-center justify-center mb-4`}>
      {icon}
    </div>
    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">{title}</p>
    <h4 className="text-xl font-black text-slate-900 tracking-tighter">{val}</h4>
    {sub && <p className="text-[9px] font-bold text-slate-400 mt-1">{sub}</p>}
  </div>
);

export default RazorpayDashboard;