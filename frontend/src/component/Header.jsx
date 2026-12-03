import React, { useEffect, useContext, useState } from 'react';
import axios from 'axios';
import { Menu, MapPin, ChevronDown } from 'lucide-react';
import { Toaster } from 'react-hot-toast';
import { AppContext } from '../context/AppContext';
 
const Header = ({ sidebarOpen, setSidebarOpen }) => {
  const { userData, setUserData, driverData, setDriverData, driverToken, token, backendUrl } = useContext(AppContext);
  
  const profile = driverToken ? driverData : userData;
  const [displayAddress, setDisplayAddress] = useState(profile?.currentAddress || "Locating...");
 
  useEffect(() => {
    const syncLocation = async (lat, lng) => {
      try {
        const geoRes = await axios.get(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`);
        const shortAddress = geoRes.data.display_name.split(',').slice(0, 2).join(', ');
        setDisplayAddress(shortAddress);

        const authToken = token || driverToken;
        if (authToken) {
          await axios.get(`${backendUrl}/user/updatelo`, {
            params: { address: geoRes.data.display_name, lat, lng },
            headers: { token: authToken }
          });
          const updateFn = token ? setUserData : setDriverData;
          updateFn(prev => ({ ...prev, currentAddress: shortAddress }));
        }
      } catch (error) {}
    };

    if (navigator.geolocation) {
      const watchId = navigator.geolocation.watchPosition(
        (pos) => syncLocation(pos.coords.latitude, pos.coords.longitude),
        (err) => console.log(err),
        { enableHighAccuracy: true, distanceFilter: 15 }
      );
      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, [token, driverToken, backendUrl, setUserData, setDriverData]);

  const getInitials = (name) => name ? name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) : "GoSafey";

  return (
    <>
      <Toaster position="top-center" />
      
      {/* FULL WIDTH FIXED CONTAINER */}
      <header className="fixed top-0 left-0 right-0 z-[100] pointer-events-none">
        
        {/* WAVE BACKGROUND LAYER */}
        <div className="absolute top-0 left-0 w-full h-[110px] md:h-[130px] overflow-hidden pointer-events-none">
          <svg 
            className="absolute top-0 left-0 w-full h-full drop-shadow-xl" 
            viewBox="0 0 1440 320" 
            preserveAspectRatio="none"
          >
            {/* Soft Shadow Wave */}
            <path 
              fill="rgba(255,255,255,0.4)" 
              d="M0,160L48,176C96,192,192,224,288,213.3C384,203,480,149,576,144C672,139,768,181,864,192C960,203,1056,181,1152,149.3C1248,117,1344,75,1392,53.3L1440,32L1440,0L1392,0C1344,0,1248,0,1152,0C1056,0,960,0,864,0C768,0,672,0,576,0C480,0,384,0,288,0C192,0,96,0,48,0L0,0Z"
              className="animate-wave-slow"
            ></path>
            {/* Main Solid Wave (Rectangle replacement) */}
            <path 
              fill="white" 
              d="M0,128L60,138.7C120,149,240,171,360,165.3C480,160,600,128,720,133.3C840,139,960,181,1080,186.7C1200,192,1320,160,1380,144L1440,128L1440,0L1380,0C1320,0,1200,0,1080,0C960,0,840,0,720,0C600,0,480,0,360,0C240,0,120,0,60,0L0,0Z"
              className="animate-wave-fast"
            ></path>
          </svg>
        </div>

        {/* HEADER CONTENT: Floating on top of the wave */}
        <div className="relative w-full h-20 px-4 md:px-10 flex items-center justify-between pointer-events-auto">
          
          {/* Menu Button */}
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)} 
            className="flex items-center justify-center h-10 w-10 md:h-12 md:w-12 rounded-full bg-[#0F172A] text-white shadow-xl hover:rotate-90 transition-all duration-500"
          >
            <Menu size={20} />
          </button>

          {/* Center Location (Floating Pill) */}
          <div className="flex-1 flex justify-center px-2 md:px-6 overflow-hidden">
            <div className="flex items-center gap-2 md:gap-3 bg-white/40 backdrop-blur-md py-1.5 px-3 md:px-5 rounded-full border border-white/60 shadow-[0_4px_12px_rgba(0,0,0,0.05)] max-w-full md:max-w-md">
              <div className="bg-amber-500 p-1.5 rounded-full shrink-0 shadow-lg shadow-amber-200">
                <MapPin size={14} className="text-white" fill="white" />
              </div>
              <div className="flex flex-col items-start min-w-0">
                <div className="flex items-center gap-1.5 leading-none">
                  <span className="text-[8px] md:text-[9px] font-black text-slate-400 uppercase tracking-widest">MY LOCATION</span>
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
                  <ChevronDown size={10} className="text-slate-300" />
                </div>
                <p className="text-[10px] md:text-xs font-bold text-slate-700 truncate w-full italic">
                  {displayAddress}
                </p>
              </div>
            </div>
          </div>

          {/* Profile Initials */}
          <div className="relative h-11 w-11 md:h-12 md:w-12 rounded-full border-2 border-white bg-[#FDE68A] flex items-center justify-center shadow-lg hover:scale-110 transition-transform shrink-0">
            {profile?.image ? (
              <img src={profile.image} alt="p" className="w-full h-full object-cover rounded-full" />
            ) : (
              <span className="text-sm font-bold text-[#92400E]">{getInitials(profile?.fullName)}</span>
            )}
          </div>
        </div>
      </header>

      {/* WAVE ANIMATION CSS */}
      <style>{`
        @keyframes waveMove {
          0% { transform: translateX(0); }
          50% { transform: translateX(-25px) scaleY(1.05); }
          100% { transform: translateX(0); }
        }
        .animate-wave-fast {
          animation: waveMove 6s ease-in-out infinite;
          transform-origin: center top;
        }
        .animate-wave-slow {
          animation: waveMove 10s ease-in-out infinite;
          opacity: 0.5;
        }
        header { 
           filter: drop-shadow(0 10px 15px rgba(0,0,0,0.03));
        }
      `}</style>
    </>
  );
};

export default Header;
