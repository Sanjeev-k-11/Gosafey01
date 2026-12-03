export const enableSecurityLock = () => {

  // ✅ Allow typing ONLY in inputs & textareas
  const isEditable = (e) => {
    const el = e.target;
    return (
      el.tagName === "INPUT" ||
      el.tagName === "TEXTAREA" ||
      el.isContentEditable
    );
  };

  /* ===============================
     BLOCK RIGHT CLICK
  =============================== */
  const disableRightClick = (e) => {
    if (!isEditable(e)) e.preventDefault();
  };

  /* ===============================
     BLOCK ALL CTRL / CMD SHORTCUTS
  =============================== */
  const disableShortcuts = (e) => {
    if (isEditable(e)) return; // allow typing

    // Block ALL Ctrl / Cmd combinations
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      e.stopPropagation();
      return false;
    }

    // Block F12
    if (e.key === "F12") {
      e.preventDefault();
      return false;
    }
  };

  /* ===============================
     BLOCK ZOOM (CTRL + SCROLL)
  =============================== */
  const disableZoomWheel = (e) => {
    if (e.ctrlKey) e.preventDefault();
  };

  /* ===============================
     BLOCK MOBILE PINCH ZOOM
  =============================== */
  const disableTouchZoom = (e) => {
    if (e.touches.length > 1) e.preventDefault();
  };

  /* ===============================
     BLOCK DOUBLE TAP ZOOM
  =============================== */
  let lastTouchEnd = 0;
  const disableDoubleTapZoom = (e) => {
    const now = Date.now();
    if (now - lastTouchEnd <= 300) e.preventDefault();
    lastTouchEnd = now;
  };

  /* ===============================
     DEVTOOLS DETECTION (SIZE CHECK)
  =============================== */
  const detectDevTools = () => {
    const threshold = 160;
    const widthDiff = window.outerWidth - window.innerWidth;
    const heightDiff = window.outerHeight - window.innerHeight;

    if (widthDiff > threshold || heightDiff > threshold) {
      document.body.innerHTML = `
        <div style="
          display:flex;
          align-items:center;
          justify-content:center;
          height:100vh;
          background:#000;
          color:#ff4444;
          font-size:22px;
          font-family:monospace;
          text-align:center;">
          🚫 Developer Tools Detected<br/>Access Denied
        </div>`;
    }
  };

  const devToolsInterval = setInterval(detectDevTools, 800);

  /* ===============================
     ATTACH LISTENERS
  =============================== */
  document.addEventListener("contextmenu", disableRightClick);
  document.addEventListener("keydown", disableShortcuts);
  document.addEventListener("wheel", disableZoomWheel, { passive: false });
  document.addEventListener("touchmove", disableTouchZoom, { passive: false });
  document.addEventListener("touchend", disableDoubleTapZoom);

  /* ===============================
     CLEANUP
  =============================== */
  return () => {
    document.removeEventListener("contextmenu", disableRightClick);
    document.removeEventListener("keydown", disableShortcuts);
    document.removeEventListener("wheel", disableZoomWheel);
    document.removeEventListener("touchmove", disableTouchZoom);
    document.removeEventListener("touchend", disableDoubleTapZoom);
    clearInterval(devToolsInterval);
  };
};
