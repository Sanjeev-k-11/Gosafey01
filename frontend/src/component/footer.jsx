import React, { useContext, useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Bus,
  Settings,
  Wallet,
  TrendingUp,
  Car
} from 'lucide-react';
import { AppContext } from '../context/AppContext';
import toast from 'react-hot-toast';

const MobileNav = () => {
  // 1️⃣ ALL HOOKS MUST BE AT THE TOP
  const { driverToken, setUserLocation } = useContext(AppContext);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const location = useLocation();

  // 2️⃣ EFFECT HOOKS (Moved above the return statement)
  useEffect(() => {
    const handleResize = () => {
      // Safety check for visualViewport
      if (!window.visualViewport) return;
      
      const vh = window.visualViewport.height;
      setKeyboardOpen(vh < window.screen.height * 0.75);
    };

    window.visualViewport?.addEventListener("resize", handleResize);
    window.addEventListener("resize", handleResize);

    return () => {
      window.visualViewport?.removeEventListener("resize", handleResize);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  // Location Effect
  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          if (setUserLocation) setUserLocation({ lat: latitude, lng: longitude });
        },
        (error) => {
          // Optional: Handle error silently or log it
          console.log("GPS Error:", error);
        },
        { enableHighAccuracy: true }
      );
    }
  }, [setUserLocation]);

  // 3️⃣ LOGIC & VARIABLES
  const isDriver = !!driverToken;
  const hideOnRoutes = ["/", "/login", "/driverR"];
  const shouldHide = hideOnRoutes.includes(location.pathname);

  const userMenu = [
    { label: "Home", path: "/dashboard", icon: <LayoutDashboard size={24} /> },
    { label: "Bus", path: "/ridetrip", icon: <Bus size={24} /> },
    { label: "Rides", path: "/myridehist", icon: <Car size={24} /> },
    { label: "Settings", path: "/setting5", icon: <Settings size={24} /> },
  ];

  const driverMenu = [
    { label: "Home", path: "/driver/dashboard", icon: <LayoutDashboard size={24} /> },
    { label: "Income", path: "/myhistory", icon: <TrendingUp size={24} /> },
    { label: "Wallet", path: "/driver/wallet", icon: <Wallet size={24} /> },
    { label: "Setting", path: "/setting", icon: <Settings size={24} /> },
  ];

  const menuItems = isDriver ? driverMenu : userMenu;

  // 4️⃣ CONDITIONAL RETURN (NOW IT IS SAFE HERE)
  if (shouldHide || keyboardOpen) {
    return null;
  }

  // 5️⃣ RENDER
  return (
    <nav className="md:hidden fixed bottom-0 left-0 w-full z-30 bg-white/90 backdrop-blur-xl border-t border-slate-100 pb-safe">
      <div className="flex items-center justify-between px-2 h-18">
        {menuItems.map((item, idx) => (
          <NavLink
            key={idx}
            to={item.path}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center justify-center py-3 transition-all duration-300
              ${isActive ? 'text-slate-900' : 'text-slate-400'}`
            }
          >
            {({ isActive }) => (
              <>
                <div className={`relative transition-transform duration-300 ${isActive ? '-translate-y-1 scale-110' : ''}`}>
                  {/* Icon */}
                  <div className={`${isActive ? 'text-amber-500' : ''}`}>
                    {item.icon}
                  </div>

                  {/* Active Dot */}
                  {isActive && (
                    <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-amber-500 rounded-full" />
                  )}
                </div>

                <span className={`text-[10px] mt-1 font-black uppercase tracking-tighter transition-opacity duration-300 ${isActive ? 'opacity-100' : 'opacity-70'}`}>
                  {item.label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
};

export default MobileNav;