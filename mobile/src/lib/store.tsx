import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Platform } from "react-native";
import { ApiError, LiveBackend, normalizeUrl, type Backend, type CallOpts } from "./api";
import { DemoBackend } from "./demo";
import type { Camera, Me, Table, WaiterRow } from "./types";

// One app, three jobs. Guests use an email account, staff a name and PIN, admins a username and password.
export type Role = "guest" | "crew" | "manager";
export type StaffRole = Exclude<Role, "guest">;

// Accounts for class demos, shown on the login screens. They only exist on our own demo server.
export const DEMO_LOGIN: Record<Role, { user: string; secret: string }> = {
  guest: { user: "demo@example.com", secret: "seatsaver" },
  crew: { user: "Mei", secret: "2468" },
  manager: { user: "admin", secret: "admin" },
};
const TOKEN_HEADER: Record<StaffRole, string> = { crew: "X-Waiter-Token", manager: "X-Staff-Token" };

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
  role: Role;
  setRole(r: Role): void;
  staffToken(r: StaffRole): string | undefined;
  staffSignIn(r: StaffRole, user: string, secret: string): Promise<void>;
  staffSignOut(r: StaffRole): void;
  staffCall<T>(r: StaffRole, path: string, opts?: CallOpts): Promise<T>;
  demoSignIn(r: Role): Promise<void>;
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
  const [role, setRole] = useState<Role>("guest");
  const [staffTokens, setStaffTokens] = useState<Record<string, string>>({}); // "live:crew" -> token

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
      try { setStaffTokens(JSON.parse((await AsyncStorage.getItem("staffTokens")) || "{}")); } catch { /* start logged out */ }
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

  const keep = useCallback((key: string, tok: string | null) => {
    setStaffTokens((cur) => {
      const next = { ...cur };
      if (tok) next[key] = tok;
      else delete next[key];
      AsyncStorage.setItem("staffTokens", JSON.stringify(next));
      return next;
    });
  }, []);
  const staffToken = useCallback((r: StaffRole) => staffTokens[`${backend.kind}:${r}`], [staffTokens, backend]);
  const staffLogin = useCallback(async (r: StaffRole, user: string, secret: string) => {
    const res = await backend.call<{ token: string }>(r === "crew" ? "/api/waiter/login" : "/api/staff/login", {
      method: "POST", body: r === "crew" ? { name: user, pin: secret } : { username: user, password: secret },
    });
    return res.token;
  }, [backend]);
  const staffSignIn = useCallback(async (r: StaffRole, user: string, secret: string) => {
    keep(`${backend.kind}:${r}`, await staffLogin(r, user, secret));
  }, [backend, keep, staffLogin]);
  const staffSignOut = useCallback((r: StaffRole) => keep(`${backend.kind}:${r}`, null), [backend, keep]);
  const staffCall = useCallback(async <T,>(r: StaffRole, path: string, opts: CallOpts = {}) => {
    try {
      return await backend.call<T>(path, { ...opts, headers: { [TOKEN_HEADER[r]]: staffToken(r) || "" } });
    } catch (e: any) {
      if (e?.status === 401) staffSignOut(r);
      throw e;
    }
  }, [backend, staffToken, staffSignOut]);

  // One tap login for demos. The first time on a new server it also creates the demo guest or waiter.
  const demoSignIn = useCallback(async (r: Role) => {
    const { user, secret } = DEMO_LOGIN[r];
    if (r === "guest") {
      try { await signIn(user, secret, false); }
      catch (e: any) {
        if (e?.status !== 401) throw e;
        await signIn(user, secret, true, "Amy");
      }
      return;
    }
    try { await staffSignIn(r, user, secret); }
    catch (e: any) {
      if (r !== "crew" || !(e?.status >= 400)) throw e;
      const headers = { [TOKEN_HEADER.manager]: await staffLogin("manager", DEMO_LOGIN.manager.user, DEMO_LOGIN.manager.secret) };
      const { waiters } = await backend.call<{ waiters: WaiterRow[] }>("/api/staff/waiters", { headers });
      if (waiters.some((w) => w.name.toLowerCase() === user.toLowerCase())) {
        throw new ApiError(`${user} has a different PIN on this server. An admin can change it.`, 409);
      }
      await backend.call("/api/staff/waiters", { method: "POST", headers, body: { name: user, pin: secret } });
      await staffSignIn(r, user, secret);
    }
  }, [backend, signIn, staffLogin, staffSignIn]);

  const value: Store = {
    role, setRole, staffToken, staffSignIn, staffSignOut, staffCall, demoSignIn,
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
