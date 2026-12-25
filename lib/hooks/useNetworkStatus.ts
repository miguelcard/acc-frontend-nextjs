'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Capacitor } from '@capacitor/core';
import { Network } from '@capacitor/network';

/**
 * Returns `true` when online, `false` when offline.
 *
 * On native (Android / iOS) this uses `@capacitor/network` which calls
 * the platform's ConnectivityManager / NWPathMonitor — these correctly
 * detect airplane mode, WiFi-off, etc.
 *
 * `navigator.onLine` is NOT reliable in Android WebView (it can stay
 * `true` even in airplane mode because loopback counts as a network
 * interface), which is why the native plugin is required.
 *
 * On the web, falls back to `navigator.onLine` + browser events.
 */
export function useNetworkStatus(): boolean {
    const isNative = Capacitor.isNativePlatform();

    // Start optimistic — assume online until we hear otherwise.
    // This prevents a flash of the offline banner on app boot.
    const [nativeOnline, setNativeOnline] = useState(true);

    // ---- Web fallback: browser events (the server snapshot is also optimistic) ----
    const webOnline = useSyncExternalStore(subscribeToBrowserStatus, () => navigator.onLine, () => true);

    useEffect(() => {
        if (!isNative) return;

        // ---- Native: use @capacitor/network ----
        // Get the current status immediately
        Network.getStatus().then((status) => {
            setNativeOnline(status.connected);
        });

        // Listen for changes
        const listener = Network.addListener('networkStatusChange', (status) => {
            setNativeOnline(status.connected);
        });

        return () => {
            listener.then((handle) => handle.remove());
        };
    }, [isNative]);

    return isNative ? nativeOnline : webOnline;
}

function subscribeToBrowserStatus(onChange: () => void): () => void {
    window.addEventListener('online', onChange);
    window.addEventListener('offline', onChange);
    return () => {
        window.removeEventListener('online', onChange);
        window.removeEventListener('offline', onChange);
    };
}
