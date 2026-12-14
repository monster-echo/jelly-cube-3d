import { native, sys } from 'cc';

/**
 * Firebase Analytics & Crashlytics native bridge for Jelly Cube 3D.
 * Safely no-ops on Web / Mini-Game / unit tests.
 */
export class AnalyticsService {
    public static logEvent(
        eventName: string,
        params: Record<string, string | number | boolean> = {},
    ): void {
        if (!sys.isNative || !eventName) return;
        try {
            const payload = JSON.stringify(params);
            if (sys.os === sys.OS.IOS) {
                native.reflection.callStaticMethod(
                    'AdMobBridge',
                    'logAnalyticsEvent:paramsJson:',
                    eventName,
                    payload,
                );
            } else if (sys.os === sys.OS.ANDROID) {
                native.reflection.callStaticMethod(
                    'com/jellycube3d/bridge/AdMobBridge',
                    'logAnalyticsEvent',
                    '(Ljava/lang/String;Ljava/lang/String;)V',
                    eventName,
                    payload,
                );
            }
        } catch {
            // Safe fallback if native bridge is not attached
        }
    }

    public static recordError(domain: string, message: string): void {
        if (!sys.isNative) return;
        try {
            if (sys.os === sys.OS.IOS) {
                native.reflection.callStaticMethod(
                    'AdMobBridge',
                    'recordError:message:',
                    domain || 'JellyCube3D',
                    message || 'Unknown error',
                );
            } else if (sys.os === sys.OS.ANDROID) {
                native.reflection.callStaticMethod(
                    'com/jellycube3d/bridge/AdMobBridge',
                    'recordError',
                    '(Ljava/lang/String;Ljava/lang/String;)V',
                    domain || 'JellyCube3D',
                    message || 'Unknown error',
                );
            }
        } catch {
            // Safe fallback if native bridge is not attached
        }
    }
}
