import React, { createContext, useEffect, useMemo, useState } from "react";
import axios from "axios";

export const AppContext = createContext();

const AppContextProvider = ({ children }) => {
  const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:4000";

  // --- TOKENS STATE ---
  const [adminToken, setAdminToken] = useState(localStorage.getItem("adminToken") || "");
  const [staffToken, setStaffToken] = useState(localStorage.getItem("staffToken") || "");

  // --- DATA STATE ---
  const [adminData, setAdminData] = useState(null);
  const [staffData, setStaffData] = useState(null);
  const [loading, setLoading] = useState(true);

  // --- ADMIN AXIOS INSTANCE ---
  const adminAxios = useMemo(() => {
    const instance = axios.create({ baseURL: backendUrl });
    instance.interceptors.request.use((config) => {
      if (adminToken) {
        config.headers.token = adminToken; // Backend expects 'token' header
      }
      return config;
    });
    return instance;
  }, [backendUrl, adminToken]);

  // --- STAFF AXIOS INSTANCE ---
  const staffAxios = useMemo(() => {
    const instance = axios.create({ baseURL: backendUrl });
    instance.interceptors.request.use((config) => {
      if (staffToken) {
        config.headers.token = staffToken; // Backend expects 'token' header
      }
      return config;
    });
    return instance;
  }, [backendUrl, staffToken]);

  // --- PROFILE FETCHERS ---
  const getAdminData = async () => {
    if (!adminToken) return;
    try {
      const { data } = await adminAxios.get('/admin/profile');
      if (data.success) setAdminData(data.admin);
    } catch (error) {
      if (error.response?.status === 401) logoutAdmin();
    }
  };

  const getStaffData = async () => {
    if (!staffToken) return;
    try {
      const { data } = await staffAxios.get('/staffro/profile');
      if (data.success) setStaffData(data.data);
    } catch (error) {
      // Avoid infinite redirect loop if /staffro/profile is not implemented on backend
      if (error.response?.status === 401 && error.response?.data?.message !== "Admin token missing") {
        logoutStaff();
      }
    }
  };

  // --- INITIAL LOAD ---
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      if (adminToken) await getAdminData();
      if (staffToken) await getStaffData();
      setLoading(false);
    };
    init();
  }, [adminToken, staffToken]);

  // --- ACTIONS ---
  const saveAdminToken = (token) => {
    localStorage.setItem("adminToken", token);
    setAdminToken(token);
  };

  const saveStaffToken = (token) => {
    localStorage.setItem("staffToken", token);
    setStaffToken(token);
  };

  const logoutAdmin = () => {
    localStorage.removeItem("adminToken");
    setAdminToken("");
    setAdminData(null);
    window.location.href = "/";
  };

  const logoutStaff = () => {
    localStorage.removeItem("staffToken");
    setStaffToken("");
    setStaffData(null);
    window.location.href = "/";
  };

  // Backward compatibility: If you were using 'authAxios' for admin, keep it as alias
  const authAxios = adminAxios;

  return (
    <AppContext.Provider
      value={{
        backendUrl,
        // Admin Exports
        adminAxios,
        authAxios, // Alias for your existing code
        adminToken,
        adminData,
        admin: adminData,
        setAdminData,
        setAdmin: setAdminData,
        getAdminData,
        saveAdminToken,
        logoutAdmin,
        
        // Staff Exports
        staffAxios,
        staffToken,
        staffData,
        setStaffData,
        getStaffData,
        saveStaffToken,
        logoutStaff,

        loading
      }}
    >
      {!loading && children}
    </AppContext.Provider>
  );
};

export default AppContextProvider;