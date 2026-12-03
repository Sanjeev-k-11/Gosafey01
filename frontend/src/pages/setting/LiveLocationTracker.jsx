import { useEffect, useContext, useRef } from 'react';
import { AppContext } from '../../context/AppContext';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;

const LiveLocationTracker = () => {
  const { driver, setDriver, authAxios, driverToken } = useContext(AppContext);
  const watchIdRef = useRef(null);
  const lastCoordsRef = useRef({ lat: 0, lng: 0 });

  const syncLocation = async (lat, lng) => {
    try {
      // 1. Check distance to avoid unnecessary API calls
      const moved = Math.abs(lastCoordsRef.current.lat - lat) > 0.0005 || 
                    Math.abs(lastCoordsRef.current.lng - lng) > 0.0005;

      let cityName = driver?.city || "Offline"; 
      let address = driver?.currentAddress;

      if (moved || !address || cityName === "Offline") {
        const res = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${MAPBOX_TOKEN}`
        );
        const data = await res.json();

        if (data.features && data.features.length > 0) {
          address = data.features[0].place_name;
          
          // Mapbox features mein se 'place' (City) dhundna
          const cityContext = data.features[0].context?.find(c => c.id.includes('place'));
          cityName = cityContext ? cityContext.text : (data.features[0].text || "Unknown");
        }
        lastCoordsRef.current = { lat, lng };
      }

      // 2. Server ko update karein (Coords ke saath city bhi bhejein agar backend support karta hai)
      await authAxios.post('/driver/update-live-location', { 
        coords: [lng, lat],
        city: cityName // Backend ko city bhejna zaroori hai
      });

      // 3. Context Update: Isse city "Offline" nahi hogi
      setDriver(prev => ({ 
        ...prev, 
        currentAddress: address,
        city: cityName, // Yahan update hona zaroori hai
        location: { type: "Point", coordinates: [lng, lat] }
      }));

    } catch (err) {
      console.error("Tracking Sync Error:", err);
    }
  };

  useEffect(() => {
    if (driverToken && driver?.isOnline) {
      // Turant pehli location lein
      navigator.geolocation.getCurrentPosition(
        (pos) => syncLocation(pos.coords.latitude, pos.coords.longitude),
        (err) => console.warn(err)
      );

      // Background watching start karein
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => syncLocation(pos.coords.latitude, pos.coords.longitude),
        (err) => console.error("GPS Watch Error:", err),
        { 
          enableHighAccuracy: true, 
          maximumAge: 5000, // 5 seconds cached chalega
          timeout: 10000 
        }
      );
    }

    return () => {
      if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current);
    };
  }, [driver?.isOnline, driverToken]);

  return null;
};

export default LiveLocationTracker;