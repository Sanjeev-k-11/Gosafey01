import { useEffect } from "react";

const GoogleTranslate = () => {
  
  // Helper to set Google's specific cookie
  const setLanguageCookie = (lang) => {
    const domain = window.location.hostname;
    // Google Translate looks for a cookie named 'googtrans' 
    // Format: /original_lang/target_lang (e.g., /en/hi)
    document.cookie = `googtrans=/en/${lang}; path=/; domain=${domain}`;
    document.cookie = `googtrans=/en/${lang}; path=/;`; // Fallback for some browsers
  };

  useEffect(() => {
    // 1. Check if user already has a saved language in LocalStorage
    const savedLanguage = localStorage.getItem("user_selected_language");
    if (savedLanguage) {
      setLanguageCookie(savedLanguage);
    }

    if (window.google && window.google.translate) return;

    window.googleTranslateElementInit = () => {
      new window.google.translate.TranslateElement(
        {
          pageLanguage: "en",
          includedLanguages: "en,hi,fr,ar",
          autoDisplay: false,
        },
        "google_translate_element"
      );
    };

    const script = document.createElement("script");
    script.src = "//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
    script.async = true;
    document.body.appendChild(script);

    // 2. Observer Logic: Watch when the user changes the language in the dropdown
    const trackLanguageChange = setInterval(() => {
      const combo = document.querySelector(".goog-te-combo");
      if (combo) {
        combo.addEventListener("change", (e) => {
          const newLang = e.target.value;
          localStorage.setItem("user_selected_language", newLang);
        });
        clearInterval(trackLanguageChange);
      }
    }, 1000);

    // 3. Force UI cleanup
    const removeBar = setInterval(() => {
      const bar = document.querySelector(".goog-te-banner-frame");
      if (bar) bar.style.display = "none";
      document.body.style.top = "0px";
    }, 300);

    return () => {
      clearInterval(removeBar);
      clearInterval(trackLanguageChange);
    };
  }, []);

  return (
    <div className="google-translate-container">
      <div id="google_translate_element" />
    </div>
  );
};

export default GoogleTranslate;