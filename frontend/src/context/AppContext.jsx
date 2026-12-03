import { createContext, useEffect, useState, useMemo } from "react";
import axios from "axios";

export const AppContext = createContext();

const AppContextProvider = ({ children }) => {
  const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:4000";

  const [token, setToken] = useState(localStorage.getItem("userToken") || "");
  const [driverToken, setDriverToken] = useState(localStorage.getItem("driverToken") || "");
  // NEW: Store sessionId for single-device security
  const [sessionId, setSessionId] = useState(localStorage.getItem("sessionId") || "");
  
  const [user, setUser] = useState(null);
  const [driver, setDriver] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  const DRIVER_ENDPOINT_PREFIXES = [
    "/driver",
    "/ride/available",
    "/ride/current-active-driver",
    "/ride/arrived",
    "/ride/driver-stats",
    "/ride/driver-insights",
    "/ride/driver-incentives",
    "/ride/driver-history",
    "/ride/activate-incentive",
    "/ride/claim-incentive",
    "/ride/incentive-history",
    "/ride/finalize-payment",
    "/payouts",
    "/support/my-complaints"
  ];

  // --- AXIOS INSTANCE WITH SESSION HEADERS ---
  const authAxios = useMemo(() => {
    const instance = axios.create({ baseURL: backendUrl });
    instance.interceptors.request.use(
      (config) => {
        const uToken = localStorage.getItem("userToken");
        const dToken = localStorage.getItem("driverToken");
        const sId = localStorage.getItem("sessionId"); // Get session ID from storage
        const url = config.url || "";

        // 1. Handle Bearer Token (Route driver endpoints to driverToken)
        const isDriverRoute = DRIVER_ENDPOINT_PREFIXES.some((prefix) => url.startsWith(prefix));
        if (isDriverRoute && dToken) {
          config.headers.Authorization = `Bearer ${dToken}`;
        } else {
          const activeToken = uToken || dToken;
          if (activeToken) config.headers.Authorization = `Bearer ${activeToken}`;
        }

        // 2. CRUCIAL: Send Session ID for security checks
        if (sId) {
          config.headers["x-session-id"] = sId;
        }

        return config;
      },
      (error) => Promise.reject(error)
    );
    return instance;
  }, [backendUrl]);

  const saveToken = (jwt) => {
    localStorage.setItem("userToken", jwt);
    setToken(jwt);
  };

  // UPDATED: Now accepts sessionId from login response
  const saveDriverToken = (jwt, sId) => {
    localStorage.setItem("driverToken", jwt);
    if (sId) {
      localStorage.setItem("sessionId", sId);
      setSessionId(sId);
    }
    setDriverToken(jwt);
  };

  const logout = (role) => {
    if (window.AndroidInterface && typeof window.AndroidInterface.onLogout === "function") {
      window.AndroidInterface.onLogout(role || "user");
    }
    // 1. Clear Auth Data
    if (role === "driver") {
      localStorage.removeItem("driverToken");
      localStorage.removeItem("sessionId"); // Clear session
      setDriverToken("");
      setSessionId("");
      setDriver(null);
    } else {
      localStorage.removeItem("userToken");
      setToken("");
      setUser(null);
    }

    // 2. Clear Preferences
    localStorage.removeItem("user_selected_language");

    // 3. Clear Google Translate Cookies
    const domain = window.location.hostname;
    const cookieBase = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    document.cookie = cookieBase;
    document.cookie = `${cookieBase} domain=${domain}`;
    document.cookie = `${cookieBase} domain=.${domain}`;

    // 4. Reset
    window.location.href = "/"; 
  };

  useEffect(() => {
    const initAuth = async () => {
      if (!token && !driverToken) {
        setIsAuthLoading(false);
        return;
      }
      setIsAuthLoading(true);
      try {
        if (token) {
          const { data } = await authAxios.get("/user/me");
          setUser(data.data);
        }
        if (driverToken) {
          const { data } = await authAxios.get("/driver/profile");
          setDriver(data.driver);
        }
      } catch (err) {
        // If token is invalid or session expired
        if (err.response?.status === 401) {
            logout(driverToken ? "driver" : "user");
        }
      } finally {
        setIsAuthLoading(false);
      }
    };
    initAuth();
  }, [token, driverToken]);

  const fetchUserData = async () => {
    if (!token) return;
    try {
      const { data } = await authAxios.get("/user/me");
      setUser(data.data);
    } catch (err) {
      console.error("Failed to refresh user data:", err);
    }
  };

  return (
    <AppContext.Provider
      value={{
        backendUrl, authAxios, token, user, saveToken, setUser,
        userData: user, setUserData: setUser, fetchUserData,
        userLocation, setUserLocation,
        driverToken, driver, saveDriverToken, setDriver, logout,
        driverData: driver, setDriverData: setDriver, isAuthLoading,
        sessionId // Exposed in case components need to check it manually
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export default AppContextProvider;