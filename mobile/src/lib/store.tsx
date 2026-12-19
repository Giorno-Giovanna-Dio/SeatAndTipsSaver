import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Platform } from "react-native";
import { LiveBackend, normalizeUrl, type Backend } from "./api";
import { DemoBackend } from "./demo";
import type { Camera, Me, Table } from "./types";

// Server address, first match wins:
// 1. what the user saved in Settings
// 2. EXPO_PUBLIC_SERVER_URL (mobile/.env or the shell when running expo start / eas update)
// 3. the Mac running `expo start` (Expo Go knows its LAN address), port 8000
// 4. the page's own host on web, port 8000
export function defaultServerUrl(): string {
  const env = process.env.EXPO_PUBLIC_SERVER_URL;
  if (env) return normalizeUrl(env);
  const hostUri = Constants.expoConfig?.hostUri; // e.g. "192.168.1.20:8081" in Expo Go during development
  if (hostUri) return `http://${hostUri.split(":")[0]}:8000`;
  if (Platform.OS === "web" && typeof window !== "undefined" && window.location?.hostname) {
    return `http://${window.location.hostname}:8000`;
  }
  return "http://127.0.0.1:8000";
}

export type Mode = "connecting" | "live" | "demo";

type Toast = { title: string; body?: string; id: number } | null;

type Store = {
  ready: boolean;
  mode: Mode;
  forceDemo: boolean;
  serverUrl: string;
  backend: Backend;
  token: string | null;
  tables: Table[];
  camera: Camera;
  me: Me | null;
  updatedAt: number;
  pendingTable: string | null;
  toast: Toast;
  setPendingTable(id: string | null): void;
  showToast(title: string, body?: string): void;
  refresh(): Promise<void>;
  setServerUrl(url: string): Promise<void>;
  setForceDemo(on: boolean): Promise<void>;
  retry(): Promise<void>;
  signIn(email: string, password: string, signup: boolean, name?: string): Promise<string>;
  signOut(): Promise<void>;
};

const Ctx = createContext<Store | null>(null);
const POLL_MS = 3000;
const demo = new DemoBackend();

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [serverUrl, setUrl] = useState(defaultServerUrl());
  const [forceDemo, setForce] = useState(false);
  const [liveOk, setLiveOk] = useState<boolean | null>(null);
  const [liveToken, setLiveToken] = useState<string | null>(null);
  const [demoToken, setDemoToken] = useState<string | null>(null);
  const [tables, setTables] = useState<Table[]>([]);
  const [camera, setCamera] = useState<Camera>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [updatedAt, setUpdatedAt] = useState(0);
  const [pendingTable, setPendingTable] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const fails = useRef(0);

  const mode: Mode = forceDemo ? "demo" : liveOk === null ? "connecting" : liveOk ? "live" : "demo";
  const token = mode === "demo" ? demoToken : liveToken;
  const backend: Backend = useMemo(
    () => (mode === "demo" ? demo : new LiveBackend(serverUrl, liveToken)),
    [mode, serverUrl, liveToken],
  );

  useEffect(() => {
    (async () => {
      const [u, t, f] = await Promise.all([
        AsyncStorage.getItem("serverUrl"), AsyncStorage.getItem("token"), AsyncStorage.getItem("forceDemo"),
      ]);
      if (u) setUrl(u);
      if (t) setLiveToken(t);
      if (f === "1") setForce(true);
      setReady(true);
    })();
  }, []);

  const showToast = useCallback((title: string, body?: string) => {
    const id = Date.now();
    setToast({ title, body, id });
    setTimeout(() => setToast((cur) => (cur && cur.id === id ? null : cur)), 3500);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const r = await backend.tables();
      setTables(r.tables);
      setCamera(r.camera);
      setUpdatedAt(Date.now());
      fails.current = 0;
      if (backend.kind === "live") setLiveOk(true);
      if (token) {
        try {
          setMe(await backend.me());
        } catch (e: any) {
          if (e?.status === 401 && backend.kind === "live") {
            setLiveToken(null);
            AsyncStorage.removeItem("token");
          }
          setMe(null);
        }
      } else setMe(null);
    } catch {
      // Two misses in a row (or the very first try) = server unreachable -> demo mode, clearly labelled.
      fails.current += 1;
      if (backend.kind === "live" && (fails.current >= 2 || liveOk === null)) setLiveOk(false);
    }
  }, [backend, token, liveOk]);

  // Live updates: poll /api/tables every 3 s (the web app's /api/stream is SSE, which React Native lacks).
  useEffect(() => {
    if (!ready) return;
    refresh();
    const t = setInterval(refresh, POLL_MS);
    return () => clearInterval(t);
  }, [ready, refresh]);

  // In demo mode, keep checking quietly whether the real server came back.
  useEffect(() => {
    if (!ready || forceDemo || liveOk !== false) return;
    const probe = setInterval(async () => {
      if (await new LiveBackend(serverUrl, null).health()) {
        fails.current = 0;
        setLiveOk(true);
      }
    }, 8000);
    return () => clearInterval(probe);
  }, [ready, forceDemo, liveOk, serverUrl]);

  const setServerUrl = useCallback(async (url: string) => {
    const u = normalizeUrl(url);
    await AsyncStorage.setItem("serverUrl", u);
    setUrl(u);
    setLiveOk(null);
    fails.current = 0;
  }, []);

  const setForceDemo = useCallback(async (on: boolean) => {
    await AsyncStorage.setItem("forceDemo", on ? "1" : "0");
    setForce(on);
    setMe(null);
  }, []);

  const retry = useCallback(async () => {
    const ok = await new LiveBackend(serverUrl, null).health();
    fails.current = 0;
    setLiveOk(ok);
  }, [serverUrl]);

  const signIn = useCallback(
    async (email: string, password: string, signup: boolean, name?: string) => {
      const r = signup ? await backend.signup(email, password, name || "") : await backend.login(email, password);
      if (backend.kind === "demo") setDemoToken(r.token);
      else {
        setLiveToken(r.token);
        await AsyncStorage.setItem("token", r.token);
      }
      return r.name;
    },
    [backend],
  );

  const signOut = useCallback(async () => {
    if (mode === "demo") setDemoToken(null);
    else {
      setLiveToken(null);
      await AsyncStorage.removeItem("token");
    }
    setMe(null);
  }, [mode]);

  const value: Store = {
    ready, mode, forceDemo, serverUrl, backend, token, tables, camera, me, updatedAt, pendingTable, toast,
    setPendingTable, showToast, refresh, setServerUrl, setForceDemo, retry, signIn, signOut,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}

export function hhmm(isoStr?: string | null): string {
  if (!isoStr) return "";
  return new Date(isoStr).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
}

export function minsUntil(isoStr: string): number {
  return Math.round((new Date(isoStr).getTime() - Date.now()) / 60000);
}
