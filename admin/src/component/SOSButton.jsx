import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { toast } from 'react-toastify';

const SOSButton = ({ authAxios }) => {
  const [isSending, setIsSending] = useState(false);

  // Function to save SOS Log to Local File Manager
  const saveLogToFile = async (data) => {
    try {
      const fileName = `EMERGENCY_LOG_${new Date().toLocaleDateString().replace(/\//g, '-')}_${Date.now()}.json`;
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      
      // Modern File System Access API (Desktop Chrome/Edge)
      if ('showSaveFilePicker' in window) {
        try {
          const handle = await window.showSaveFilePicker({
            suggestedName: fileName,
            types: [{ description: 'JSON Log File', accept: { 'application/json': ['.json'] } }],
          });
          const writable = await handle.createWritable();
          await writable.write(blob);
          await writable.close();
          toast.success("Security log saved to local storage");
        } catch (err) {
          // User cancelled the picker
          console.log("File save cancelled");
        }
      } else {
        // Fallback for Mobile/Other Browsers
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error("Critical: File save failed", err);
    }
  };

  const handleSOS = async () => {
    if (!window.confirm("⚠️ TRIGGER EMERGENCY SOS? This will alert our 24/7 Admin team and your Emergency Contacts.")) return;
    
    setIsSending(true);
    const toastId = toast.loading("Initiating Emergency Protocols...");

    try {
      // Get Live Location
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { longitude, latitude } = pos.coords;

          const { data } = await authAxios.post('/safety/panic', {
            longitude,
            latitude
          });

          if (data.success) {
            toast.update(toastId, { 
              render: "EMERGENCY PROTOCOLS ACTIVE. HELP IS ON THE WAY.", 
              type: "error", 
              isLoading: false, 
              autoClose: false 
            });
            
            // Save data to device file manager
            await saveLogToFile(data.logData);
          }
        },
        (err) => {
          toast.update(toastId, { 
            render: "Location Access Denied! Call Emergency Services Manually.", 
            type: "error", 
            isLoading: false 
          });
        },
        { enableHighAccuracy: true }
      );
    } catch (error) {
      toast.update(toastId, { render: "SOS Failed. Call 100 immediately!", type: "error", isLoading: false });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <button 
      onClick={handleSOS}
      disabled={isSending}
      className={`w-20 h-20 rounded-full flex flex-col items-center justify-center shadow-[0_0_30px_rgba(220,38,38,0.5)] transition-all active:scale-90 border-4 border-white ${isSending ? 'bg-gray-400' : 'bg-red-600 hover:bg-red-700 animate-pulse'}`}
    >
      <AlertTriangle color="white" size={32} />
      <span className="text-white text-[10px] font-black uppercase mt-1">Panic</span>
    </button>
  );
};

export default SOSButton;