/**
 * Bridge helpers for syncing WebView permissions (Location, Microphone, Notifications)
 * with the native Android app via window.AndroidInterface.
 */

export const isAndroidWebView = () => {
  return typeof window !== "undefined" && Boolean(window.AndroidInterface);
};

export const requestAndroidPermission = (type) => {
  try {
    const bridge = window.AndroidInterface;
    if (!bridge) return false;

    if (typeof bridge.requestPermission === "function") {
      bridge.requestPermission(type);
      return true;
    }

    if (type === "location" && typeof bridge.requestLocationPermission === "function") {
      bridge.requestLocationPermission();
      return true;
    }
    if (type === "microphone" && typeof bridge.requestMicPermission === "function") {
      bridge.requestMicPermission();
      return true;
    }
    if (type === "notifications" && typeof bridge.requestNotificationPermission === "function") {
      bridge.requestNotificationPermission();
      return true;
    }
    if (type === "camera" && typeof bridge.requestCameraPermission === "function") {
      bridge.requestCameraPermission();
      return true;
    }
  } catch (err) {
    console.warn("Android permission bridge error:", err);
  }
  return false;
};

export const openAndroidAppSettings = () => {
  try {
    if (window.AndroidInterface && typeof window.AndroidInterface.openAppSettings === "function") {
      window.AndroidInterface.openAppSettings();
      return true;
    }
  } catch (err) {
    console.warn("openAppSettings bridge error:", err);
  }
  return false;
};

export const syncAndroidPermissionPref = (type, enabled) => {
  try {
    if (window.AndroidInterface && typeof window.AndroidInterface.setPermissionPreference === "function") {
      window.AndroidInterface.setPermissionPreference(type, Boolean(enabled));
      return true;
    }
  } catch (err) {
    console.warn("setPermissionPreference bridge error:", err);
  }
  return false;
};

export const checkAndroidPermission = (type) => {
  try {
    if (window.AndroidInterface && typeof window.AndroidInterface.isPermissionGranted === "function") {
      return Boolean(window.AndroidInterface.isPermissionGranted(type));
    }
  } catch (err) {
    console.warn("isPermissionGranted bridge error:", err);
  }
  return null;
};
