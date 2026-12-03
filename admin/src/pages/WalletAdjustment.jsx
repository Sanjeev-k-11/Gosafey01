import React, { useState, useContext, useEffect } from 'react';
import { AppContext } from '../context/AppContext';
import { 
  Wallet, 
  ArrowUpRight, 
  ArrowDownLeft, 
  ShieldCheck, 
  User, 
  Truck, 
  AlertCircle,
  Loader2,
  Search,
  X,
  CheckCircle
} from 'lucide-react';
import toast from 'react-hot-toast';

const WalletAdjustment = () => {
  const { authAxios } = useContext(AppContext);
  const [loading, setLoading] = useState(false);
  
  // Search State
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    targetId: '',
    role: 'driver', // Default to driver
    action: 'credit', // Default to add money
    amount: '',
    reason: ''
  });

  const [showConfirm, setShowConfirm] = useState(false);

  // --- 1. SEARCH LOGIC (Debounced) ---
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (searchQuery.length >= 2) {
        handleSearch();
      } else {
        setSearchResults([]);
      }
    }, 500); // Wait 500ms after typing stops

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, formData.role]);

  const handleSearch = async () => {
    setIsSearching(true);
    try {
      let endpoint = '';
      // Choose endpoint based on Role
      if (formData.role === 'driver') {
        endpoint = `/admin/search?search=${searchQuery}`; 
      } else {
        endpoint = `/admin/riders?search=${searchQuery}`; 
      }

      const res = await authAxios.get(endpoint);
      
      if (res.data.success) {
        // Robust data extraction (Backend might return 'drivers', 'riders', 'users', or 'data')
        const results = 
          res.data.drivers || 
          res.data.riders || 
          res.data.users || 
          res.data.data || 
          [];
          
        setSearchResults(results);
      }
    } catch (error) {
      console.error("Search Error:", error);
    } finally {
      setIsSearching(false);
    }
  };

  // --- 2. SELECTION LOGIC ---
  const handleSelectAccount = (account) => {
    setSelectedAccount(account);
    // We send the account's _id as 'targetId' to the backend
    setFormData(prev => ({ ...prev, targetId: account._id }));
    setSearchQuery("");
    setSearchResults([]);
  };

  const clearSelection = () => {
    setSelectedAccount(null);
    setFormData(prev => ({ ...prev, targetId: '' }));
    setSearchQuery("");
  };

  const handleRoleChange = (newRole) => {
    setFormData(prev => ({ ...prev, role: newRole, targetId: '' }));
    setSelectedAccount(null);
    setSearchQuery("");
    setSearchResults([]);
  };

  // --- 3. SUBMISSION LOGIC ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.targetId || !selectedAccount) {
      return toast.error("Please search and select an account first");
    }
    if (!formData.amount || !formData.reason) {
      return toast.error("Please fill all fields");
    }
    if (isNaN(formData.amount) || Number(formData.amount) <= 0) {
      return toast.error("Please enter a valid amount");
    }

    setShowConfirm(true);
  };

  const confirmAdjustment = async () => {
    setLoading(true);
    try {
      // NOTE: Ensure your Backend Controller maps 'targetId' to 'driverId' or 'userId'
      const payload = {
        targetId: formData.targetId,
        role: formData.role,
        action: formData.action,
        amount: Number(formData.amount),
        reason: formData.reason
      };

      console.log("Sending Payload:", payload); // Debugging

      // API Call
const res = await authAxios.post('/admin/adjust-wallet', payload);
      if (res.data.success) {
        toast.success(res.data.message || "Wallet adjusted successfully!");
        
        // Reset Form
        setFormData({
          targetId: '',
          role: 'driver',
          action: 'credit',
          amount: '',
          reason: ''
        });
        setSelectedAccount(null);
        setShowConfirm(false);
      }
    } catch (error) {
      console.error("Adjustment Error:", error);
      const errorMsg = error.response?.data?.message || "Internal Server Error";
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      <div className="max-w-3xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex items-center gap-4">
          <div className="bg-indigo-600 p-3 rounded-2xl shadow-lg shadow-indigo-200">
            <Wallet className="text-white" size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tight">Wallet Adjustment</h1>
            <p className="text-slate-500 text-sm font-medium">Search account & adjust balance manually</p>
          </div>
        </div>

        {/* Main Form Card */}
        <div className="bg-white border border-slate-200 rounded-[2.5rem] shadow-sm overflow-hidden">
          <form onSubmit={handleSubmit} className="p-8 space-y-6">
            
            {/* Role Selection */}
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => handleRoleChange('driver')}
                className={`flex items-center justify-center gap-3 p-4 rounded-2xl border-2 transition-all ${
                  formData.role === 'driver' 
                  ? "border-indigo-600 bg-indigo-50 text-indigo-700" 
                  : "border-slate-100 bg-slate-50 text-slate-400"
                }`}
              >
                <Truck size={20} />
                <span className="font-bold">Driver</span>
              </button>
              <button
                type="button"
                onClick={() => handleRoleChange('user')}
                className={`flex items-center justify-center gap-3 p-4 rounded-2xl border-2 transition-all ${
                  formData.role === 'user' 
                  ? "border-indigo-600 bg-indigo-50 text-indigo-700" 
                  : "border-slate-100 bg-slate-50 text-slate-400"
                }`}
              >
                <User size={20} />
                <span className="font-bold">User</span>
              </button>
            </div>

            <div className="space-y-4">
              {/* --- SEARCH OR SELECTED ACCOUNT --- */}
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-2">
                  Select {formData.role === 'driver' ? 'Driver' : 'User'}
                </label>
                
                {!selectedAccount ? (
                  <div className="relative z-20"> {/* z-index added for dropdown */}
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                    <input 
                      type="text"
                      placeholder={`Search by Name or Phone number...`}
                      className="w-full pl-12 pr-12 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-700 outline-none focus:ring-2 ring-indigo-500 transition-all"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {isSearching && (
                      <div className="absolute right-4 top-1/2 -translate-y-1/2">
                        <Loader2 className="animate-spin text-indigo-500" size={20} />
                      </div>
                    )}

                    {/* Search Results Dropdown */}
                    {searchResults.length > 0 && (
                      <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 max-h-60 overflow-y-auto">
                        {searchResults.map((item) => (
                          <div 
                            key={item._id}
                            onClick={() => handleSelectAccount(item)}
                            className="p-4 hover:bg-slate-50 cursor-pointer border-b border-slate-50 last:border-0 flex justify-between items-center group"
                          >
                            <div>
                              <p className="text-sm font-black text-slate-800">{item.fullName}</p>
                              <p className="text-xs text-slate-500">{item.phone}</p>
                            </div>
                            <div className="opacity-0 group-hover:opacity-100 text-indigo-600">
                              <ArrowUpRight size={18} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  // Selected Account View
                  <div className="flex items-center justify-between p-4 bg-indigo-50 border border-indigo-100 rounded-2xl">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-indigo-200 rounded-full flex items-center justify-center text-indigo-700 font-bold">
                        {selectedAccount.fullName?.charAt(0) || "U"}
                      </div>
                      <div>
                        <p className="text-sm font-black text-indigo-900">{selectedAccount.fullName}</p>
                        <p className="text-xs text-indigo-600 font-medium">{selectedAccount.phone}</p>
                      </div>
                    </div>
                    <button 
                      type="button" 
                      onClick={clearSelection}
                      className="p-2 bg-white rounded-xl text-slate-400 hover:text-red-500 shadow-sm transition-colors"
                    >
                      <X size={18} />
                    </button>
                  </div>
                )}
              </div>

              {/* Action & Amount */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-2">
                    Action
                  </label>
                  <select 
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-700 outline-none focus:ring-2 ring-indigo-500 transition-all appearance-none"
                    value={formData.action}
                    onChange={(e) => setFormData(prev => ({...prev, action: e.target.value}))}
                  >
                    <option value="credit">Add Money (Credit)</option>
                    <option value="debit">Remove Money (Debit)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-2">
                    Amount (₹)
                  </label>
                  <input 
                    type="number"
                    placeholder="0.00"
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-700 outline-none focus:ring-2 ring-indigo-500 transition-all"
                    value={formData.amount}
                    onChange={(e) => setFormData(prev => ({...prev, amount: e.target.value}))}
                    required
                  />
                </div>
              </div>

              {/* Reason */}
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-2">
                  Adjustment Reason (Internal Note)
                </label>
                <textarea 
                  rows="3"
                  placeholder="Example: Bonus for good service OR Refund for failed ride..."
                  className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-700 outline-none focus:ring-2 ring-indigo-500 transition-all"
                  value={formData.reason}
                  onChange={(e) => setFormData(prev => ({...prev, reason: e.target.value}))}
                  required
                />
              </div>
            </div>

            {/* Submit Button */}
            <button 
              type="submit"
              className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-widest hover:bg-black transition-all flex items-center justify-center gap-3 group shadow-xl shadow-slate-200"
            >
              Process Adjustment
              <ShieldCheck className="group-hover:scale-110 transition-transform" />
            </button>
          </form>
        </div>

        {/* Warning Note */}
        <div className="flex gap-3 bg-amber-50 border border-amber-100 p-4 rounded-2xl">
          <AlertCircle className="text-amber-500 shrink-0" size={20} />
          <p className="text-[11px] font-bold text-amber-700">
            Note: Start typing a Name or Phone number to search.
          </p>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-[2.5rem] p-8 max-w-md w-full shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="text-center space-y-4">
              <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center ${formData.action === 'credit' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                {formData.action === 'credit' ? <ArrowUpRight size={32} /> : <ArrowDownLeft size={32} />}
              </div>
              <h3 className="text-xl font-black text-slate-800 uppercase">Verify Transaction</h3>
              <p className="text-slate-500 font-bold text-sm">
                Confirm <span className="text-slate-900">{formData.action}</span> of 
                <span className="text-indigo-600"> ₹{formData.amount}</span> for:
              </p>
              
              {/* Selected User Details in Modal */}
              <div className="bg-slate-50 p-4 rounded-2xl text-left border border-slate-100 flex items-center gap-3">
                 <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-slate-600 font-bold border border-slate-200 shadow-sm">
                    {selectedAccount?.fullName?.charAt(0) || "U"}
                 </div>
                 <div>
                    <p className="text-sm font-black text-slate-800">{selectedAccount?.fullName}</p>
                    <p className="text-xs font-mono text-slate-500">{selectedAccount?.phone}</p>
                 </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button 
                  onClick={() => setShowConfirm(false)}
                  className="flex-1 py-4 border border-slate-200 rounded-2xl font-black text-slate-500 hover:bg-slate-50 transition-all uppercase text-xs"
                >
                  Cancel
                </button>
                <button 
                  disabled={loading}
                  onClick={confirmAdjustment}
                  className={`flex-1 py-4 text-white rounded-2xl font-black uppercase text-xs transition-all flex items-center justify-center gap-2 ${
                    formData.action === 'credit' ? 'bg-emerald-500 hover:bg-emerald-600' : 'bg-red-500 hover:bg-red-600'
                  }`}
                >
                  {loading ? <Loader2 className="animate-spin" size={18} /> : "Confirm & Pay"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WalletAdjustment;