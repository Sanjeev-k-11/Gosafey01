import { motion, AnimatePresence } from 'framer-motion';
import { NavLink, useNavigate } from 'react-router-dom';
import { useContext } from 'react';
import {
  Home, MapPin, History, Settings, LogOut,
  Wallet, User, LayoutDashboard, Truck,
  Bus, Ticket, BadgePercent, Car, ShieldCheck,TicketPercent 
} from 'lucide-react';
import { AppContext } from '../context/AppContext';
import '../index.css'
const RAPIDO_AMBER = "#FFC107";

const Sidebar = ({ closeSidebar }) => {
  const navigate = useNavigate();
  const { user, driver, logout, driverToken } = useContext(AppContext);

  const isDriver = !!driverToken;
  const currentUser = isDriver ? driver : user;

  // Calculate initials for the mini-avatar
  const initials = currentUser?.fullName
    ? currentUser.fullName.split(" ").map(n => n[0]).join("").toUpperCase()
    : "??";

  // ================= NAVIGATION CONFIG =================
  const driverMenu = [
    { icon: <LayoutDashboard size={22} />, label: "Dashboard", path: "/driver/dashboard" },
    { icon: <Car size={22} />, label: "RideStart", path: "/driverRide" },
    { icon: <History size={22} />, label: "Booking", path: "/DriverBooked" },
    { icon: <BadgePercent size={22} />, label: "Income", path: "/myhistory" },
    { icon: <Wallet size={22} />, label: "Wallet", path: "/driver/wallet" },
    { icon: <ShieldCheck size={22} />, label: "Incentive", path: "/driverIncentive" },
    { icon: <User size={22} />, label: "Profile", path: "/profile/driver" },
    { icon: <Settings size={22} />, label: "Settings", path: "/setting" },
  ];

  const userMenu = [
    { icon: <LayoutDashboard size={22} />, label: "Dashboard", path: "/dashboard" },
    { icon: <MapPin size={22} />, label: "Book Ride", path: "/bookride" },
    { icon: <Truck size={22} />, label: "Parcel Book", path: "/parcel/page" },
    { icon: <Bus size={22} />, label: "Book Bus", path: "/ridetrip" },
    { icon: <Ticket size={22} />, label: "Ticket", path: "/book-trip" },
    { icon: <History size={22} />, label: "My Ride", path: "/myridehist" },
    { icon: <User size={22} />, label: "Profile", path: "/profile" },
    { icon: <TicketPercent size={22} />, label: "Coupons", path: "/offers" },
    { icon: <Settings size={22} />, label: "Settings", path: "/setting5" },


  ];

  const menuItems = isDriver ? driverMenu : userMenu;

  const handleLogout = () => {
    logout(isDriver ? "driver" : "user");
    navigate(isDriver ? "/driverR" : "/login");
    closeSidebar();
  };

  return (
    <>
      {/* Backdrop with Blur */}
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeSidebar}
          className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40 lg:hidden "
        />
      </AnimatePresence>

      <motion.aside
        initial={{ x: -300 }}
        animate={{ x: 0 }}
        exit={{ x: -300 }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="fixed top-0 left-0 w-[280px] h-screen
                   bg-white/80 backdrop-blur-2xl border-r border-slate-200/50 
                   p-6 z-50 flex flex-col shadow-[20px_0_40px_rgba(0,0,0,0.02)]"
      >
        {/* LOGO SECTION */}
        <div className="mb-10 mt-8 px-2">
          <div className="flex items-center gap-3">
              
            <div>
               
            </div>
          </div>
        </div>

        {/* MINI PROFILE CARD (Matches your Profile Page style) */}
        <div className="mb-8 p-4 rounded-3xl bg-slate-50 border border-slate-100 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-900 flex items-center justify-center text-lg font-black text-amber-500 shadow-inner shrink-0">
            {initials}
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-black text-slate-900 truncate">
              {currentUser?.fullName || "Guest User"}
            </p>
            <div className="flex items-center gap-1">
              <div className={`w-1.5 h-1.5 rounded-full ${isDriver ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">
                {isDriver ? 'Duty Online' : 'Active Account'}
              </p>
            </div>
          </div>
        </div>

        {/* NAVIGATION LINKS */}
        <nav className="flex-1 space-y-1 overflow-y-auto no-scrollbar -mx-2 px-2">
          {menuItems.map((item, idx) => (
            <NavLink
              key={idx}
              to={item.path}
              onClick={closeSidebar}
              className={({ isActive }) =>
                `group relative flex items-center gap-4 p-3.5 rounded-2xl transition-all duration-300
                ${isActive
                  ? 'bg-slate-900 text-amber-400 shadow-xl shadow-slate-200'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className={`${isActive ? 'scale-110' : 'group-hover:translate-x-1 transition-transform'}`}>
                    {item.icon}
                  </span>

                  <span className="text-sm font-bold tracking-tight">
                    {item.label}
                  </span>

                  {isActive && (
                    <motion.div
                      layoutId="activeBar"
                      className="ml-auto w-1 h-5 bg-amber-400 rounded-full"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* FOOTER / LOGOUT */}
        <div className="pt-4 pb-0 mt-4 border-t border-slate-100">
          <button
            onClick={handleLogout}
            className="group flex items-center gap-4  text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-2xl w-full transition-all duration-200"
          >
            <div className="p-2 rounded-xl group-hover:bg-red-100 transition-colors">
              <LogOut size={20} />
            </div>
            <span className="text-sm font-black uppercase tracking-widest">Logout</span>
          </button>
        </div>
      </motion.aside>
    </>
  );
};

export default Sidebar;