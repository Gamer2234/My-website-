import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase';
import { CANONICAL_RANKS, DEFAULT_SERVER_CONFIG, THEME_OPTIONS } from '../data/ranks';
import type {
  AdminAuditLog,
  MinecraftEdition,
  OrderStatus,
  RankItem,
  RankOrder,
  ServerConfig,
  ThemeAccent,
  ThreeDQuality,
  UserProfile,
} from '../types/store';

export interface AdminStatus {
  configuredViaEnv: boolean;
  claimed: boolean;
  needsFirstRunSetup: boolean;
  adminVerified: boolean;
}

interface StoreContextValue {
  user: UserProfile | null;
  authLoading: boolean;
  authError: string | null;
  isAdmin: boolean;
  adminStatus: AdminStatus;
  ranks: RankItem[];
  serverConfig: ServerConfig;
  myOrders: RankOrder[];
  themeAccent: ThemeAccent;
  reducedMotion: boolean;
  threeDQuality: ThreeDQuality;
  registerWithEmail: (payload: {
    displayName?: string;
    email?: string;
    password: string;
    minecraftIgn: string;
    minecraftEdition: MinecraftEdition;
    discordUsername: string;
  }) => Promise<void>;
  loginWithEmail: (payload: { identifier: string; password: string }) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  changePassword: (payload: {
    currentPassword: string;
    newPassword: string;
  }) => Promise<void>;
  updatePlayerProfile: (patch: {
    displayName: string;
    minecraftIgn: string;
    minecraftEdition: MinecraftEdition;
    discordUsername: string;
  }) => Promise<void>;
  updateAppearancePreferences: (patch: {
    themeAccent?: ThemeAccent;
    reducedMotion?: boolean;
    threeDQuality?: ThreeDQuality;
  }) => Promise<void>;
  submitRankOrder: (payload: {
    rank: RankItem;
    minecraftIgn: string;
    minecraftEdition: MinecraftEdition;
    discordUsername: string;
    utrNumber: string;
    playerNote: string;
  }) => Promise<RankOrder>;
  refreshAdminStatus: () => Promise<AdminStatus | null>;
  claimAdminPasscode: (passcode: string) => Promise<void>;
  unlockAdminConsole: (passcode: string) => Promise<void>;
  fetchAdminOverview: () => Promise<{ orders: RankOrder[]; auditLogs: AdminAuditLog[] }>;
  seedCanonicalCatalog: () => Promise<void>;
  adminUpdateRank: (rank: RankItem) => Promise<void>;
  adminUpdateServerConfig: (config: ServerConfig) => Promise<void>;
  adminReviewOrder: (
    order: RankOrder,
    status: OrderStatus,
    adminNote: string,
  ) => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const LOCAL_THEME_KEY = 'apex_smp_theme_accent';
const LOCAL_MOTION_KEY = 'apex_smp_reduced_motion';
const LOCAL_3D_KEY = 'apex_smp_3d_quality';

function getInitialReducedMotion(): boolean {
  try {
    const saved = localStorage.getItem(LOCAL_MOTION_KEY);
    if (saved === 'true') return true;
    if (saved === 'false') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

function getInitialTheme(): ThemeAccent {
  try {
    const saved = localStorage.getItem(LOCAL_THEME_KEY) as ThemeAccent | null;
    if (saved && THEME_OPTIONS.some((t) => t.id === saved)) return saved;
  } catch {
    // ignore storage failures
  }
  return 'amber';
}

function getInitial3DQuality(): ThreeDQuality {
  try {
    const saved = localStorage.getItem(LOCAL_3D_KEY) as ThreeDQuality | null;
    if (saved === 'high' || saved === 'balanced' || saved === 'off') return saved;
  } catch {
    // ignore storage failures
  }
  return 'high';
}

async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const res = await fetch(url, { ...options, headers });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Auth token kept strictly in React memory (never localStorage/sessionStorage)
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [adminStatus, setAdminStatus] = useState<AdminStatus>({
    configuredViaEnv: false,
    claimed: false,
    needsFirstRunSetup: false,
    adminVerified: false,
  });

  const [ranks, setRanks] = useState<RankItem[]>(CANONICAL_RANKS);
  const [serverConfig, setServerConfig] = useState<ServerConfig>(DEFAULT_SERVER_CONFIG);
  const [myOrders, setMyOrders] = useState<RankOrder[]>([]);

  const [themeAccent, setThemeAccent] = useState<ThemeAccent>(getInitialTheme);
  const [reducedMotion, setReducedMotion] = useState<boolean>(getInitialReducedMotion);
  const [threeDQuality, setThreeDQuality] = useState<ThreeDQuality>(getInitial3DQuality);

  // Sync theme attribute to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', themeAccent);
    try {
      localStorage.setItem(LOCAL_THEME_KEY, themeAccent);
    } catch {
      // ignore
    }
  }, [themeAccent]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_MOTION_KEY, String(reducedMotion));
    } catch {
      // ignore
    }
  }, [reducedMotion]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_3D_KEY, threeDQuality);
    } catch {
      // ignore
    }
  }, [threeDQuality]);

  // Load canonical ranks & server config from backend
  useEffect(() => {
    let active = true;
    apiRequest<{ ranks: RankItem[]; serverConfig: ServerConfig }>('/api/store')
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data.ranks) && data.ranks.length > 0) {
          setRanks(data.ranks);
        }
        if (data.serverConfig) {
          setServerConfig({ ...DEFAULT_SERVER_CONFIG, ...data.serverConfig });
        }
      })
      .catch(() => {
        // fallback cleanly to canonical client defaults
      });
    return () => {
      active = false;
    };
  }, []);

  const applyAuthenticatedPayload = useCallback(
    (payload: { token: string; user: UserProfile; orders?: RankOrder[] }) => {
      setSessionToken(payload.token);
      setUser(payload.user);
      setMyOrders(payload.orders ?? []);
      setThemeAccent(payload.user.themeAccent);
      setReducedMotion(payload.user.reducedMotion);
      setThreeDQuality(payload.user.threeDQuality);
      setAuthError(null);
    },
    [],
  );

  // Restore Firebase Google session if present on desktop/compatible browser
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setAuthLoading(false);
        return;
      }
      try {
        const idToken = await fbUser.getIdToken();
        const resp = await apiRequest<{
          token: string;
          user: UserProfile;
          orders: RankOrder[];
        }>('/api/auth/firebase', {
          method: 'POST',
          body: JSON.stringify({ idToken }),
        });
        applyAuthenticatedPayload(resp);
      } catch {
        // Ignore silent restore errors; user can log in directly
      } finally {
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, [applyAuthenticatedPayload]);

  const refreshAdminStatus = useCallback(async (): Promise<AdminStatus | null> => {
    if (!sessionToken) return null;
    try {
      const status = await apiRequest<AdminStatus>(
        '/api/admin/status',
        { method: 'GET' },
        sessionToken,
      );
      setAdminStatus(status);
      return status;
    } catch {
      return null;
    }
  }, [sessionToken]);

  useEffect(() => {
    if (sessionToken) {
      void refreshAdminStatus();
    } else {
      setAdminStatus({
        configuredViaEnv: false,
        claimed: false,
        needsFirstRunSetup: false,
        adminVerified: false,
      });
    }
  }, [sessionToken, refreshAdminStatus]);

  const registerWithEmail = useCallback(
    async (payload: {
      displayName?: string;
      email?: string;
      password: string;
      minecraftIgn: string;
      minecraftEdition: MinecraftEdition;
      discordUsername: string;
    }) => {
      setAuthError(null);
      const data = await apiRequest<{
        token: string;
        user: UserProfile;
        orders: RankOrder[];
      }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ ...payload, themeAccent }),
      });
      applyAuthenticatedPayload(data);
    },
    [applyAuthenticatedPayload, themeAccent],
  );

  const loginWithEmail = useCallback(
    async (payload: { identifier: string; password: string }) => {
      setAuthError(null);
      const data = await apiRequest<{
        token: string;
        user: UserProfile;
        orders: RankOrder[];
      }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      applyAuthenticatedPayload(data);
    },
    [applyAuthenticatedPayload],
  );

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const idToken = await cred.user.getIdToken();
      const data = await apiRequest<{
        token: string;
        user: UserProfile;
        orders: RankOrder[];
      }>('/api/auth/firebase', {
        method: 'POST',
        body: JSON.stringify({ idToken }),
      });
      applyAuthenticatedPayload(data);

      // Sync basic user doc in Firestore when signed in via Firebase Auth
      if (cred.user.emailVerified && cred.user.email) {
        try {
          await setDoc(
            doc(db, 'users', cred.user.uid),
            {
              uid: cred.user.uid,
              email: cred.user.email,
              displayName: data.user.displayName,
              minecraftIgn: data.user.minecraftIgn,
              minecraftEdition: data.user.minecraftEdition,
              discordUsername: data.user.discordUsername,
              themeAccent: data.user.themeAccent,
              reducedMotion: data.user.reducedMotion,
              threeDQuality: data.user.threeDQuality,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
            { merge: true },
          );
        } catch {
          // non-blocking Firestore mirror
        }
      }
    } catch (error) {
      const raw = error instanceof Error ? error.message : String(error);
      const friendly =
        /initial state|sessionStorage|popup|blocked|closed-by-user|storage-partitioned/i.test(
          raw,
        )
          ? 'Google popup sign-in was blocked by your mobile/iframe browser storage rules. Please use Minecraft Username & Password above—it works directly on this page.'
          : raw;
      setAuthError(friendly);
      throw new Error(friendly);
    }
  }, [applyAuthenticatedPayload]);

  const signOut = useCallback(async () => {
    setSessionToken(null);
    setUser(null);
    setMyOrders([]);
    setAdminStatus({
      configuredViaEnv: false,
      claimed: false,
      needsFirstRunSetup: false,
      adminVerified: false,
    });
    try {
      await firebaseSignOut(auth);
    } catch {
      // ignore if signed in via password auth only
    }
  }, []);

  const changePassword = useCallback(
    async (payload: { currentPassword: string; newPassword: string }) => {
      if (!sessionToken) {
        throw new Error('Please sign in to change your password.');
      }
      const data = await apiRequest<{ ok: boolean; user: UserProfile }>(
        '/api/auth/change-password',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
        sessionToken,
      );
      setUser(data.user);
    },
    [sessionToken],
  );

  const updatePlayerProfile = useCallback(
    async (patch: {
      displayName: string;
      minecraftIgn: string;
      minecraftEdition: MinecraftEdition;
      discordUsername: string;
    }) => {
      if (!sessionToken) {
        throw new Error('Please sign in to update your profile.');
      }
      const data = await apiRequest<{ user: UserProfile }>(
        '/api/profile',
        {
          method: 'PUT',
          body: JSON.stringify(patch),
        },
        sessionToken,
      );
      setUser(data.user);
    },
    [sessionToken],
  );

  const updateAppearancePreferences = useCallback(
    async (patch: {
      themeAccent?: ThemeAccent;
      reducedMotion?: boolean;
      threeDQuality?: ThreeDQuality;
    }) => {
      if (patch.themeAccent) setThemeAccent(patch.themeAccent);
      if (typeof patch.reducedMotion === 'boolean') setReducedMotion(patch.reducedMotion);
      if (patch.threeDQuality) setThreeDQuality(patch.threeDQuality);

      if (sessionToken) {
        try {
          const data = await apiRequest<{ user: UserProfile }>(
            '/api/profile',
            {
              method: 'PUT',
              body: JSON.stringify(patch),
            },
            sessionToken,
          );
          setUser(data.user);
        } catch {
          // local preview remains active
        }
      }
    },
    [sessionToken],
  );

  const submitRankOrder = useCallback(
    async (payload: {
      rank: RankItem;
      minecraftIgn: string;
      minecraftEdition: MinecraftEdition;
      discordUsername: string;
      utrNumber: string;
      playerNote: string;
    }): Promise<RankOrder> => {
      if (!sessionToken) {
        throw new Error('Please sign in first to submit a rank verification order.');
      }
      const data = await apiRequest<{ order: RankOrder; user: UserProfile }>(
        '/api/orders',
        {
          method: 'POST',
          body: JSON.stringify({
            rankId: payload.rank.id,
            minecraftIgn: payload.minecraftIgn,
            minecraftEdition: payload.minecraftEdition,
            discordUsername: payload.discordUsername,
            utrNumber: payload.utrNumber,
            playerNote: payload.playerNote,
          }),
        },
        sessionToken,
      );
      setMyOrders((prev) => [data.order, ...prev]);
      setUser(data.user);
      return data.order;
    },
    [sessionToken],
  );

  const claimAdminPasscode = useCallback(
    async (passcode: string) => {
      if (!sessionToken) throw new Error('Sign in required.');
      const data = await apiRequest<{ token: string; adminVerified: boolean }>(
        '/api/admin/claim',
        {
          method: 'POST',
          body: JSON.stringify({ passcode }),
        },
        sessionToken,
      );
      setSessionToken(data.token);
      setAdminStatus((prev) => ({
        ...prev,
        claimed: true,
        needsFirstRunSetup: false,
        adminVerified: true,
      }));
    },
    [sessionToken],
  );

  const unlockAdminConsole = useCallback(
    async (passcode: string) => {
      if (!sessionToken) throw new Error('Sign in required.');
      const data = await apiRequest<{ token: string; adminVerified: boolean }>(
        '/api/admin/unlock',
        {
          method: 'POST',
          body: JSON.stringify({ passcode }),
        },
        sessionToken,
      );
      setSessionToken(data.token);
      setAdminStatus((prev) => ({ ...prev, adminVerified: true }));
    },
    [sessionToken],
  );

  const fetchAdminOverview = useCallback(async () => {
    if (!sessionToken) throw new Error('Sign in required.');
    return apiRequest<{ orders: RankOrder[]; auditLogs: AdminAuditLog[] }>(
      '/api/admin/overview',
      { method: 'GET' },
      sessionToken,
    );
  }, [sessionToken]);

  const seedCanonicalCatalog = useCallback(async () => {
    if (!sessionToken) throw new Error('Admin authorization required.');
    const data = await apiRequest<{ ranks: RankItem[]; serverConfig: ServerConfig }>(
      '/api/admin/seed',
      { method: 'POST' },
      sessionToken,
    );
    setRanks(data.ranks);
    setServerConfig(data.serverConfig);
  }, [sessionToken]);

  const adminUpdateRank = useCallback(
    async (rank: RankItem) => {
      if (!sessionToken) throw new Error('Admin authorization required.');
      const data = await apiRequest<{ rank: RankItem }>(
        `/api/admin/ranks/${encodeURIComponent(rank.id)}`,
        {
          method: 'PUT',
          body: JSON.stringify(rank),
        },
        sessionToken,
      );
      setRanks((prev) =>
        prev.map((item) => (item.id === data.rank.id ? data.rank : item)),
      );
    },
    [sessionToken],
  );

  const adminUpdateServerConfig = useCallback(
    async (config: ServerConfig) => {
      if (!sessionToken) throw new Error('Admin authorization required.');
      const data = await apiRequest<{ serverConfig: ServerConfig }>(
        '/api/admin/config',
        {
          method: 'PUT',
          body: JSON.stringify(config),
        },
        sessionToken,
      );
      setServerConfig(data.serverConfig);
    },
    [sessionToken],
  );

  const adminReviewOrder = useCallback(
    async (order: RankOrder, status: OrderStatus, adminNote: string) => {
      if (!sessionToken) throw new Error('Admin authorization required.');
      const data = await apiRequest<{ order: RankOrder }>(
        `/api/admin/orders/${encodeURIComponent(order.orderId)}/review`,
        {
          method: 'POST',
          body: JSON.stringify({ status, adminNote }),
        },
        sessionToken,
      );
      setMyOrders((prev) =>
        prev.map((o) => (o.orderId === data.order.orderId ? data.order : o)),
      );
    },
    [sessionToken],
  );

  const value: StoreContextValue = {
    user,
    authLoading,
    authError,
    isAdmin: adminStatus.adminVerified,
    adminStatus,
    ranks,
    serverConfig,
    myOrders,
    themeAccent,
    reducedMotion,
    threeDQuality,
    registerWithEmail,
    loginWithEmail,
    signInWithGoogle,
    signOut,
    changePassword,
    updatePlayerProfile,
    updateAppearancePreferences,
    submitRankOrder,
    refreshAdminStatus,
    claimAdminPasscode,
    unlockAdminConsole,
    fetchAdminOverview,
    seedCanonicalCatalog,
    adminUpdateRank,
    adminUpdateServerConfig,
    adminReviewOrder,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
