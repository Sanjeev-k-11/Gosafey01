import { Menu, X, Bell, Search, User } from 'lucide-react';

const Header = ({ sidebarOpen, setSidebarOpen }) => {
  return (
    <header className="fixed top-0 left-0 right-0 h-20 bg-white/80 backdrop-blur-md border-b border-slate-200 z-[60] flex items-center px-6 justify-between shadow-sm">
      <div className="flex items-center gap-6">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2.5 rounded-xl bg-slate-50 text-slate-600 hover:bg-emerald-50 hover:text-emerald-600 transition-all duration-200"
        >
          {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
        
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center shadow-lg shadow-emerald-200">
             <span className="text-white font-black text-xl italic leading-none">G</span>
          </div>
          <h1 className="font-black text-xl tracking-tighter text-slate-900 uppercase">
            GoSafe <span className="text-emerald-600">Admin</span>
          </h1>
        </div>
      </div>

      <div className="hidden md:flex items-center bg-slate-100 px-4 py-2 rounded-2xl w-96 border border-transparent focus-within:border-emerald-200 focus-within:bg-white transition-all">
        <Search size={18} className="text-slate-400" />
        <input 
          type="text" 
          placeholder="Search records, drivers, or IDs..." 
          className="bg-transparent border-none outline-none ml-3 text-sm w-full font-medium"
        />
      </div>
      
      <div className="flex items-center gap-4">
        <button className="relative p-2 text-slate-400 hover:text-emerald-600 transition-colors">
          <Bell size={22} />
          <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
        </button>
        
        <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-black text-slate-900 leading-none uppercase">Admin User</p>
            <p className="text-[10px] font-bold text-emerald-600 uppercase">Super Control</p>
          </div>
          <div className="h-10 w-10 bg-slate-900 rounded-xl flex items-center justify-center font-bold text-emerald-400 shadow-md">
            <User size={20} />
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;