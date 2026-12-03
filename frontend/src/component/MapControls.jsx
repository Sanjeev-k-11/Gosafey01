import React, { useState, useCallback } from "react";
import { useMap } from "react-map-gl";
import { 
  Plus, 
  Minus, 
  Compass, 
  LocateFixed, 
  Maximize, 
  Minimize, 
  Share2,
  Loader2
} from "lucide-react";

const MapControls = () => {
  const { current: map } = useMap();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  // --- 1. Zoom Logic ---
  const handleZoomIn = () => map?.zoomIn({ duration: 300 });
  const handleZoomOut = () => map?.zoomOut({ duration: 300 });

  // --- 2. Compass Logic ---
  const handleResetNorth = () => {
    map?.flyTo({ bearing: 0, pitch: 0, duration: 1000 });
  };

  // --- 3. Share Location Logic (New Feature) ---
  const handleShareLocation = () => {
    if (!map) return;
    
    // Get current center of the map
    const center = map.getCenter();
    const lat = center.lat.toFixed(6);
    const lng = center.lng.toFixed(6);
    
    // Create a Google Maps link
    const shareUrl = `https://www.google.com/maps?q=${lat},${lng}`;
    const shareText = `Check out my current location! 📍`;

    // Use native mobile share if available (works on mobile)
    if (navigator.share) {
      navigator.share({
        title: 'My Location',
        text: shareText,
        url: shareUrl,
      }).catch(console.error);
    } else {
      // Fallback for Desktop: Copy to clipboard
      navigator.clipboard.writeText(shareUrl);
      alert("Location link copied to clipboard! 📋");
    }
  };

  // --- 4. Locate / Focus Logic ---
  const handleLocateMe = () => {
    setIsLocating(true);
    if (!navigator.geolocation) {
      setIsLocating(false);
      return;
    }
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        map?.flyTo({
          center: [position.coords.longitude, position.coords.latitude],
          zoom: 15,
          duration: 2000,
        });
        setIsLocating(false);
      },
      (error) => {
        console.error(error);
        setIsLocating(false);
      },
      { enableHighAccuracy: true }
    );
  };

  // --- 5. Fullscreen Logic ---
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullscreen(false);
      }
    }
  };

  return (
    <div className="absolute top-25 right-4 flex flex-col gap-4 z-50">
      
      {/* GROUP 1: Navigation (Zoom & Compass) */}
      <div className="flex flex-col bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-slate-100 overflow-hidden">
        <ControlButton 
          onClick={handleZoomIn} 
          icon={<Plus size={22} strokeWidth={2.5} />} 
          label="Zoom In" 
          border 
        />
        <ControlButton 
          onClick={handleZoomOut} 
          icon={<Minus size={22} strokeWidth={2.5} />} 
          label="Zoom Out" 
          border 
        />
        <ControlButton 
          onClick={handleResetNorth} 
          icon={<Compass size={22} strokeWidth={2.5} />} 
          label="Reset North" 
        />
      </div>

      {/* GROUP 2: Actions (Share, Locate, Fullscreen) */}
      <div className="flex flex-col bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-slate-100 overflow-hidden">
        
        {/* SHARE BUTTON (New) */}
        <ControlButton 
          onClick={handleShareLocation} 
          icon={<Share2 size={20} strokeWidth={2.5} />} 
          label="Share Location"
          className="text-indigo-600 hover:bg-indigo-50"
          border
        />

      

        {/* FULLSCREEN */}
        <ControlButton 
          onClick={toggleFullscreen} 
          icon={isFullscreen ? <Minimize size={22} strokeWidth={2.5} /> : <Maximize size={22} strokeWidth={2.5} />} 
          label="Fullscreen" 
        />
      </div>

    </div>
  );
};

// --- Reusable Button Component ---
const ControlButton = ({ onClick, icon, label, className = "", border = false }) => (
  <button
    type="button"
    onClick={onClick}
    title={label}
    className={`
      w-12 h-12 flex items-center justify-center 
      text-slate-700 hover:text-black
      hover:bg-slate-50 active:bg-slate-100 
      transition-all duration-200 active:scale-90
      ${border ? 'border-b border-slate-100' : ''}
      ${className}
    `}
  >
    {icon}
  </button>
);

export default MapControls;