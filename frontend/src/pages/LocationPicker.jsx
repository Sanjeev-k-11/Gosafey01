import React, { useState, useEffect, useRef } from "react";
import Map, { Marker, Source, Layer } from "react-map-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { MapPin, Circle, Crosshair, Loader2, Search } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;

const LocationPicker = ({ onLocationSelect, locationData, routePolyline, hideMap = false }) => {
  const mapRef = useRef();
  const [viewport, setViewport] = useState({
    latitude: 25.5941,
    longitude: 85.1376,
    zoom: 12,
  });

  const [activeField, setActiveField] = useState("pickup");
  const [queries, setQueries] = useState({ pickup: "", drop: "" });
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) return toast.error("GPS not supported by browser");
    setIsLocating(true);
    
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const { latitude, longitude } = pos.coords;
      try {
        const res = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${longitude},${latitude}.json?access_token=${MAPBOX_TOKEN}`
        );
        const data = await res.json();
        const place = data.features?.[0];
        if (!place) {
          toast.error("Could not resolve current address");
          setIsLocating(false);
          return;
        }

        const locationObj = {
          address: place.place_name,
          areaName: place.text,
          city: place.context?.find((c) => c.id.includes("place"))?.text || "Unknown",
          coords: { latitude, longitude },
        };

        onLocationSelect("pickup", locationObj);
        setQueries((prev) => ({ ...prev, pickup: place.text }));
        if (!hideMap) mapRef.current?.flyTo({ center: [longitude, latitude], zoom: 15, duration: 2000 });
        toast.success("Pickup set to Current Location");
      } catch (e) {
        toast.error("Failed to get address");
      } finally {
        setIsLocating(false);
      }
    }, () => {
      toast.error("Location permission denied");
      setIsLocating(false);
    });
  };

  // FIXED: Cleaned up duplicate logic and syntax errors
  const fetchSuggestions = async (val) => {
    if (!val || val.length < 3) {
      setSuggestions([]);
      return;
    }
    try {
      const proximity = `${viewport.longitude},${viewport.latitude}`;
      const res = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(val)}.json?access_token=${MAPBOX_TOKEN}&limit=10&country=IN&proximity=${proximity}&types=poi,address,neighborhood,place,locality`
      );
      const data = await res.json();
      setSuggestions(data.features || []);
    } catch (e) { 
      console.error("Search error:", e); 
    }
  };
 
  const handleSelectSuggestion = (place) => {
    if (!place || !place.center) return;
    const [lng, lat] = place.center;
    const data = {
      address: place.place_name,
      areaName: place.text,
      city: place.context?.find((c) => c.id.includes("place"))?.text || "Unknown",
      coords: { latitude: Number(lat), longitude: Number(lng) },
    };
    onLocationSelect(activeField, data);
    setQueries((prev) => ({ ...prev, [activeField]: place.text }));
    setShowSuggestions(false);
    if (!hideMap) mapRef.current?.flyTo({ center: [lng, lat], zoom: 15, duration: 1500 });
  };

  const isValidCoord = (coords) => coords && typeof coords.latitude === 'number' && !isNaN(coords.latitude);

  useEffect(() => {
    if (!hideMap && routePolyline?.geometry?.coordinates?.length > 0 && mapRef.current) {
      const coords = routePolyline.geometry.coordinates;
      const bounds = coords.reduce(
        (acc, coord) => [
          [Math.min(acc[0][0], coord[0]), Math.min(acc[0][1], coord[1])],
          [Math.max(acc[1][0], coord[0]), Math.max(acc[1][1], coord[1])],
        ],
        [[coords[0][0], coords[0][1]], [coords[0][0], coords[0][1]]]
      );
      mapRef.current.fitBounds(bounds, { padding: 50, duration: 2000 });
    }
  }, [routePolyline, hideMap]);

  return (
    <div className="flex flex-col h-full space-y-4">
      <div className="bg-white rounded-[2.5rem] p-6 shadow-2xl border-2 border-slate-100 relative z-20">
        <div className="relative space-y-4">
          <div className="absolute left-[1.35rem] top-10 bottom-10 w-0.5 border-l-2 border-dashed border-slate-200 z-0" />
          
          <div className="relative flex items-center gap-3">
            <div className="flex-1 relative">
              <Circle className={`absolute left-4 top-1/2 -translate-y-1/2 ${activeField === 'pickup' ? 'text-emerald-500' : 'text-slate-300'}`} size={14} />
              <input
                value={activeField === "pickup" ? queries.pickup : (locationData.pickup?.areaName || "")}
                onChange={(e) => { setQueries({ ...queries, pickup: e.target.value }); fetchSuggestions(e.target.value); }}
                onFocus={() => { setActiveField("pickup"); setShowSuggestions(true); }}
                placeholder="Pick-up Point"
                className={`w-full bg-slate-50 border-2 ${activeField === 'pickup' ? 'border-emerald-500' : 'border-transparent'} rounded-2xl py-4 pl-12 pr-4 text-sm font-bold outline-none transition-all`}
              />
            </div>
            <button onClick={handleGetCurrentLocation} className="p-4 bg-emerald-500 text-white rounded-2xl shadow-lg shadow-emerald-200 active:scale-95 transition-transform">
              {isLocating ? <Loader2 className="animate-spin" size={20}/> : <Crosshair size={20}/>}
            </button>
          </div>

          <div className="relative">
            <MapPin className={`absolute left-4 top-1/2 -translate-y-1/2 ${activeField === "drop" ? "text-amber-500" : "text-slate-400"}`} size={18} />
            <input
              value={activeField === "drop" ? queries.drop : (locationData.drop?.areaName || "")}
              onChange={(e) => { setQueries({ ...queries, drop: e.target.value }); fetchSuggestions(e.target.value); }}
              onFocus={() => { setActiveField("drop"); setShowSuggestions(true); }}
              placeholder="Drop-off Destination"
              className={`w-full bg-slate-50 border-2 ${activeField === 'drop' ? 'border-amber-500' : 'border-transparent'} rounded-2xl py-4 pl-12 pr-4 text-sm font-bold outline-none transition-all`}
            />
          </div>
        </div>

        <AnimatePresence>
          {showSuggestions && suggestions.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute left-0 right-0 top-[105%] bg-white border-2 border-slate-100 rounded-3xl z-30 overflow-hidden shadow-2xl p-2">
              {suggestions.map((place) => (
                <div key={place.id} onClick={() => handleSelectSuggestion(place)} className="p-4 hover:bg-slate-50 cursor-pointer flex items-center gap-3 rounded-2xl transition-colors">
                  <div className="p-2 bg-slate-100 rounded-xl"><Search size={16} className="text-slate-500" /></div>
                  <div className="flex-1 overflow-hidden">
                    <h4 className="text-sm font-black truncate text-slate-800 uppercase tracking-tight">{place.text}</h4>
                    <p className="text-[10px] text-slate-400 truncate font-bold uppercase">{place.place_name}</p>
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {!hideMap && (
        <div className="h-[350px] w-full rounded-[2.5rem] overflow-hidden border-4 border-white shadow-xl relative bg-slate-50">
          <Map
            ref={mapRef}
            initialViewState={viewport}
            onMove={(e) => setViewport(e.viewState)}
            mapboxAccessToken={MAPBOX_TOKEN}
            mapStyle="mapbox://styles/mapbox/light-v11"
            style={{ width: "100%", height: "100%" }}
          >
            {routePolyline && (
              <Source id="routeSource" type="geojson" data={routePolyline}>
                <Layer id="routeLayer" type="line" paint={{ "line-color": "#10b981", "line-width": 4, "line-opacity": 0.8 }} />
              </Source>
            )}
            {isValidCoord(locationData.pickup?.coords) && (
              <Marker latitude={locationData.pickup.coords.latitude} longitude={locationData.pickup.coords.longitude} anchor="center">
                <div className="w-5 h-5 bg-white border-4 border-emerald-500 rounded-full shadow-xl" />
              </Marker>
            )}
            {isValidCoord(locationData.drop?.coords) && (
              <Marker latitude={locationData.drop.coords.latitude} longitude={locationData.drop.coords.longitude} anchor="bottom">
                <div className="bg-amber-500 text-white p-2 rounded-xl shadow-lg border-2 border-white"><MapPin size={16} fill="white" /></div>
              </Marker>
            )}
          </Map>
        </div>
      )}
    </div>
  );
};

export default LocationPicker;