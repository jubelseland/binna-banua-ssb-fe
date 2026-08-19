// Simulasi Firebase FCM Push Notification (Sesuai referensi one-school-pwa)
export const requestNotificationPermission = async () => {
  if (typeof window === "undefined" || !("Notification" in window)) {
    console.warn("Notification not supported in this browser.");
    return null;
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      const dummyToken = "fcm_dummy_token_ssb_" + Math.random().toString(36).substring(7);
      localStorage.setItem("fcm_token_cached", dummyToken);
      console.log("FCM Notification Permission Granted! Dummy token generated:", dummyToken);
      return dummyToken;
    }
  } catch (err) {
    console.error("Failed to request notification permission:", err);
  }
  return null;
};

export const removeFCMTokenOnLogout = async () => {
  if (typeof window !== "undefined") {
    localStorage.removeItem("fcm_token_cached");
    console.log("FCM token removed on logout.");
  }
};

export const initForegroundMessageListener = async () => {
  console.log("Initialized foreground message listener for SSB notifications.");
};
