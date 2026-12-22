/* Pixel's native parts (android/, Kotlin): the share screen and the notification listener run without the app, from the
   address and code mirrored here (setPixel); the rest drives the notification settings. With no Pi linked, the listener
   hands the notifications to the app instead (onNotif, only while the app listens), for the phone's own Pixel. null where
   the module is absent (Expo Go, the web). */
import { NativeModule, requireOptionalNativeModule } from 'expo';

export type PhoneApp = { pkg: string; label: string };
export type NotifSettings = { on: boolean; title: boolean; apps: PhoneApp[]; access: boolean };
export type TestResult = { ok: boolean; message: string };
export type Joined = 'ok' | 'rate' | 'vieux';            // on Pixel's own Wi-Fi; not found or refused; before Android 10
export type Written = 'ok' | 'absent' | 'eteint' | 'protege' | 'petit' | 'autre' | 'rate' | 'annule';   // PixelTag.kt
export type PhoneNotif = { app: string; title?: string; category?: string };   // what Pixel gets: never the text

type Events = { onNotif(n: PhoneNotif): void };

declare class PixelNativeModule extends NativeModule<Events> {
  readonly version: string;
  pickAgendaPhoto(): Promise<string | null>;                // one resized JPEG, null on cancellation
  nextAlarmAt(): Promise<number>;                            // Android's next alarm, in ms since epoch, or 0
  showAlarms(): Promise<boolean>;
  setAlarm(hour: number, minute: number, days: number[]): Promise<boolean>; // java.util.Calendar, Sunday = 1, [] = once
  joinWifi(ssid: string, key: string): Promise<Joined>;      // only this app goes on it (PixelWifi.kt)
  leaveWifi(): Promise<void>;
  canWriteTag(): Promise<boolean>;                           // this phone has NFC
  writeTag(url: string): Promise<Written>;                   // waits for a tag, until stopTag()
  stopTag(): Promise<void>;
  setPixel(url: string | null): Promise<void>;                 // Pixel's QR code address (http://pixel.local:8080/?t=<code>), or none
}

declare class NotificationModule extends PixelNativeModule {
  getNotif(): Promise<NotifSettings>;
  setNotifOn(on: boolean): Promise<void>;
  setNotifTitle(on: boolean): Promise<void>;
  setNotifApps(apps: Record<string, string>): Promise<void>;   // package -> label
  notifAccess(): boolean;                                      // Android's "Accès aux notifications" for Pixel
  openNotifAccess(): Promise<boolean>;
  openAppInfo(): Promise<boolean>;
  listApps(): Promise<PhoneApp[]>;                             // the launcher's apps, by name
  sendTest(): Promise<TestResult>;                             // to his Pi, the way the listener sends (a Pi linked)
}

const pixel = requireOptionalNativeModule<PixelNativeModule>('PixelNative');
export const notifications = pixel && 'getNotif' in pixel && typeof pixel.getNotif === 'function'
  ? pixel as NotificationModule : null;
export default pixel;
