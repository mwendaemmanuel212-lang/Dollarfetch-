
  async function enablePhoneNotifications() {
    if (pushLoading) return;

    setPushLoading(true);
    setError("");
    setPushEnabled(false);
    setPushStatus("Enabling phone notifications...");

    const watchdog = window.setTimeout(() => {
      setPushLoading(false);
      setPushEnabled(false);
      setPushStatus("Please try enabling phone notifications again.");
    }, 25000);

    try {
      if (
        !("Notification" in window) ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window)
      ) {
        throw new Error("unsupported");
      }

      const permission = await withTimeout(
        Notification.requestPermission(),
        "permission",
        15000
      );

      if (permission !== "granted") {
        throw new Error("permission");
      }

      const userResult = await withTimeout(
        supabase.auth.getUser(),
        "account",
        10000
      );

      if (userResult.error || !userResult.data.user) {
        throw new Error("account");
      }

      const registration = await withTimeout(
        navigator.serviceWorker.register("/sw.js", {
          scope: "/",
        }),
        "service worker",
        10000
      );

      const readyRegistration = await withTimeout(
        navigator.serviceWorker.ready,
        "service worker",
        10000
      );

      const activeRegistration =
        readyRegistration.active ? readyRegistration : registration;

      let subscription = await withTimeout(
        activeRegistration.pushManager.getSubscription(),
        "subscription",
        10000
      );

      if (!subscription) {
        subscription = await withTimeout(
          activeRegistration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey:
              urlBase64ToUint8Array(PUBLIC_VAPID_KEY) as BufferSource,
          }),
          "subscription",
          15000
        );
      }

      await registerDevice(subscription);

      setPushEnabled(true);
      setPushStatus("Phone notifications are enabled.");
      setError("");
    } catch {
      setPushEnabled(false);
      setPushStatus(
        "Phone notifications could not be enabled. Please try again."
      );
      setError("");
    } finally {
      window.clearTimeout(watchdog);
      setPushLoading(false);
    }
  }
