import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import type {
  Channel,
  CommentItem,
  DownloadEntry,
  NotificationItem,
  Playlist,
  ReactionType,
  ThemeMode,
  UserProfile,
  VideoItem,
  WatchHistoryEntry,
  YouTubeSubscription,
} from '../types';
import {
  GOOGLE_BASIC_SCOPES,
  GOOGLE_YOUTUBE_SCOPES,
  getAuthRedirectUrl,
  supabase,
} from '../lib/supabase';
import { SEED_CHANNELS, SEED_COMMENTS, SEED_VIDEOS } from '../lib/seed';
import {
  fetchUserYouTubeLikedVideos,
  fetchUserYouTubeSubscriptions,
  getYouTubeApiKey,
  saveYouTubeApiKey,
} from '../lib/youtube';

const THEME_KEY = 'tratube.theme';
const GUEST_HISTORY_KEY = 'tratube.guest_history.v1';
const GUEST_STORE_KEY = 'tratube.guest_store.v1';
const DOWNLOADS_KEY = 'tratube.downloads.v1';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface GuestStore {
  reactions: Record<string, 'like' | 'dislike'>;
  subscriptions: string[];
  playlists: Playlist[];
  comments: Record<string, CommentItem[]>;
  likedCommentIds: string[];
  deletedCommentIds: string[];
}

function defaultGuestPlaylists(): Playlist[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'local-watch-later',
      user_id: 'guest',
      name: 'Watch later',
      description: 'Videos you saved to watch later on this device.',
      slug: 'watch-later',
      visibility: 'private',
      created_at: now,
      video_ids: [],
    },
    {
      id: 'local-favorites',
      user_id: 'guest',
      name: 'Favorites',
      description: 'Your favorite videos on this device.',
      slug: 'favorites',
      visibility: 'private',
      created_at: now,
      video_ids: [],
    },
  ];
}

function loadGuestStore(): GuestStore {
  try {
    const raw = localStorage.getItem(GUEST_STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GuestStore>;
      return {
        reactions: parsed.reactions || {},
        subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : [],
        playlists:
          Array.isArray(parsed.playlists) && parsed.playlists.length > 0
            ? parsed.playlists
            : defaultGuestPlaylists(),
        comments: parsed.comments || {},
        likedCommentIds: Array.isArray(parsed.likedCommentIds) ? parsed.likedCommentIds : [],
        deletedCommentIds: Array.isArray(parsed.deletedCommentIds) ? parsed.deletedCommentIds : [],
      };
    }
  } catch {
    // ignore
  }
  return {
    reactions: {},
    subscriptions: [],
    playlists: defaultGuestPlaylists(),
    comments: {},
    likedCommentIds: [],
    deletedCommentIds: [],
  };
}

function saveGuestStore(store: GuestStore) {
  try {
    localStorage.setItem(GUEST_STORE_KEY, JSON.stringify(store));
  } catch {
    // ignore
  }
}

function loadDownloads(): DownloadEntry[] {
  try {
    const raw = localStorage.getItem(DOWNLOADS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveDownloads(items: DownloadEntry[]) {
  try {
    localStorage.setItem(DOWNLOADS_KEY, JSON.stringify(items.slice(0, 60)));
  } catch {
    // ignore
  }
}

function loadGuestHistory(): WatchHistoryEntry[] {
  try {
    const raw = localStorage.getItem(GUEST_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveGuestHistory(entries: WatchHistoryEntry[]) {
  try {
    localStorage.setItem(GUEST_HISTORY_KEY, JSON.stringify(entries.slice(0, 60)));
  } catch {
    // ignore
  }
}

function hydrateVideos(videos: VideoItem[], channels: Channel[]): VideoItem[] {
  const chMap = new Map(channels.map((c) => [c.id, c]));
  return videos.map((v) => ({ ...v, channel: v.channel || chMap.get(v.channel_id) }));
}

interface ToastMessage {
  id: number;
  text: string;
}

interface AppContextValue {
  // Theme
  theme: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;

  // Connectivity & loading
  loadingCatalog: boolean;
  supabaseOnline: boolean;
  catalogError: string | null;
  reloadCatalog: () => Promise<void>;

  // Catalog
  channels: Channel[];
  videos: VideoItem[];
  shorts: VideoItem[];
  allVideos: VideoItem[];
  getChannel: (id: string) => Channel | undefined;
  getChannelByHandle: (handle: string) => Channel | undefined;
  getVideo: (id: string) => VideoItem | undefined;
  registerExternalVideos: (items: VideoItem[]) => void;

  // Auth & profile
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  authLoading: boolean;
  signInWithEmail: (email: string, password: string) => Promise<{ error: string | null }>;
  signUpWithEmail: (email: string, password: string, displayName: string) => Promise<{ error: string | null }>;
  signInWithYouTube: () => Promise<{ error: string | null }>;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;

  // User interactions (work instantly as guest via localStorage, synced to Supabase when signed in)
  reactions: Record<string, 'like' | 'dislike'>;
  subscriptions: Set<string>;
  playlists: Playlist[];
  history: WatchHistoryEntry[];
  downloads: DownloadEntry[];
  notifications: NotificationItem[];
  unreadNotificationCount: number;
  toggleReaction: (videoId: string, type: 'like' | 'dislike') => Promise<void>;
  toggleSubscribe: (channelId: string) => Promise<void>;
  recordWatchProgress: (videoId: string, progressSec: number, durationSec: number) => Promise<void>;
  incrementView: (videoId: string) => void;
  removeHistoryItem: (videoId: string) => Promise<void>;
  clearHistory: () => Promise<void>;
  recordDownload: (entry: DownloadEntry) => void;
  removeDownload: (videoId: string) => void;
  clearDownloads: () => void;
  createPlaylist: (name: string, description?: string, visibility?: 'public' | 'unlisted' | 'private') => Promise<Playlist | null>;
  deletePlaylist: (playlistId: string) => Promise<void>;
  toggleVideoInPlaylist: (playlistId: string, videoId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;

  // Comments
  fetchComments: (videoId: string) => Promise<{ comments: CommentItem[]; likedIds: Set<string> }>;
  postComment: (videoId: string, body: string, parentId?: string | null) => Promise<CommentItem | null>;
  deleteComment: (commentId: string) => Promise<boolean>;
  toggleCommentLike: (commentId: string, currentlyLiked: boolean) => Promise<boolean>;

  // Video upload / import / delete
  publishVideo: (input: {
    title: string;
    description: string;
    category: string;
    tags: string[];
    isShort: boolean;
    thumbnailUrl: string;
    videoUrlHd: string;
    videoUrlSd?: string | null;
    videoUrlWebm?: string | null;
    youtubeVideoId?: string | null;
    durationSec: number;
    visibility: 'public' | 'unlisted' | 'private';
  }) => Promise<{ video: VideoItem | null; error: string | null }>;
  deleteVideo: (videoId: string) => Promise<{ error: string | null }>;
  uploadMediaFile: (bucket: 'videos' | 'thumbnails', file: File) => Promise<{ url: string | null; error: string | null }>;

  // YouTube API & OAuth sync
  youtubeApiKey: string;
  setYouTubeApiKeyValue: (key: string) => void;
  providerToken: string | null;
  ytSubscriptions: YouTubeSubscription[];
  ytLikedVideos: VideoItem[];
  ytSyncError: string | null;
  ytSyncing: boolean;
  syncYouTubeAccount: () => Promise<void>;

  // PWA Install App
  canInstallApp: boolean;
  isAppInstalled: boolean;
  triggerInstallApp: () => Promise<void>;
  installModalOpen: boolean;
  openInstallModal: () => void;
  closeInstallModal: () => void;

  // Modals & toast
  authModalOpen: boolean;
  authModalReason: string | null;
  openAuthModal: (reason?: string) => void;
  closeAuthModal: () => void;
  saveModalVideoId: string | null;
  openSaveModal: (videoId: string) => void;
  closeSaveModal: () => void;
  shareModalTarget: { videoId: string; title: string; currentTime?: number } | null;
  openShareModal: (target: { videoId: string; title: string; currentTime?: number }) => void;
  closeShareModal: () => void;
  downloadModalVideo: VideoItem | null;
  openDownloadModal: (video: VideoItem) => void;
  closeDownloadModal: () => void;
  showToast: (text: string) => void;
  getVideoReaction: (videoId: string) => ReactionType;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY) as ThemeMode | null;
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    } catch {
      // ignore
    }
    return 'light';
  });
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light');

  const [channels, setChannels] = useState<Channel[]>(SEED_CHANNELS);
  const [rawVideos, setRawVideos] = useState<VideoItem[]>(SEED_VIDEOS);
  const [externalVideos, setExternalVideos] = useState<Record<string, VideoItem>>({});
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [supabaseOnline, setSupabaseOnline] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const initialGuest = useMemo(() => loadGuestStore(), []);
  const [reactions, setReactions] = useState<Record<string, 'like' | 'dislike'>>(initialGuest.reactions);
  const [subscriptions, setSubscriptions] = useState<Set<string>>(new Set(initialGuest.subscriptions));
  const [playlists, setPlaylists] = useState<Playlist[]>(initialGuest.playlists);
  const [history, setHistory] = useState<WatchHistoryEntry[]>(() => loadGuestHistory());
  const [downloads, setDownloads] = useState<DownloadEntry[]>(() => loadDownloads());
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [youtubeApiKey, setYoutubeApiKey] = useState<string>(() => getYouTubeApiKey());
  const [ytSubscriptions, setYtSubscriptions] = useState<YouTubeSubscription[]>([]);
  const [ytLikedVideos, setYtLikedVideos] = useState<VideoItem[]>([]);
  const [ytSyncError, setYtSyncError] = useState<string | null>(null);
  const [ytSyncing, setYtSyncing] = useState(false);

  // PWA install prompt
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isAppInstalled, setIsAppInstalled] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia('(display-mode: standalone)').matches
  );
  const [installModalOpen, setInstallModalOpen] = useState(false);

  // Modals
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalReason, setAuthModalReason] = useState<string | null>(null);
  const [saveModalVideoId, setSaveModalVideoId] = useState<string | null>(null);
  const [shareModalTarget, setShareModalTarget] = useState<{
    videoId: string;
    title: string;
    currentTime?: number;
  } | null>(null);
  const [downloadModalVideo, setDownloadModalVideo] = useState<VideoItem | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastSeq = useRef(0);
  const viewedThisSession = useRef<Set<string>>(new Set());
  const lastProgressPush = useRef<Record<string, number>>({});

  const showToast = useCallback((text: string) => {
    const id = ++toastSeq.current;
    setToasts((prev) => [...prev.slice(-2), { id, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Capture PWA beforeinstallprompt
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsAppInstalled(true);
      setInstallPrompt(null);
      setInstallModalOpen(false);
      showToast('TraTube installed!');
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, [showToast]);

  const triggerInstallApp = useCallback(async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstallPrompt(null);
        setInstallModalOpen(false);
      }
      return;
    }
    setInstallModalOpen(true);
  }, [installPrompt]);

  // Theme application
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
      setResolvedTheme(dark ? 'dark' : 'light');
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);

  const setTheme = useCallback((mode: ThemeMode) => {
    setThemeState(mode);
    try {
      localStorage.setItem(THEME_KEY, mode);
    } catch {
      // ignore
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [resolvedTheme, setTheme]);

  // Helper to update guest store
  const mutateGuest = useCallback((updater: (curr: GuestStore) => GuestStore) => {
    const next = updater(loadGuestStore());
    saveGuestStore(next);
    return next;
  }, []);

  // Catalog fetch from Supabase
  const reloadCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    setCatalogError(null);
    try {
      const [chRes, vidRes] = await Promise.all([
        supabase.from('channels').select('*').order('subscriber_base_count', { ascending: false }),
        supabase
          .from('videos')
          .select('*')
          .in('visibility', ['public', 'unlisted'])
          .order('published_at', { ascending: false }),
      ]);
      if (chRes.error) throw chRes.error;
      if (vidRes.error) throw vidRes.error;

      if (chRes.data && chRes.data.length > 0) setChannels(chRes.data as Channel[]);
      if (vidRes.data && vidRes.data.length > 0) setRawVideos(vidRes.data as VideoItem[]);
      setSupabaseOnline(true);
    } catch {
      setSupabaseOnline(false);
      setCatalogError(null);
      setChannels((prev) => (prev.length ? prev : SEED_CHANNELS));
      setRawVideos((prev) => (prev.length ? prev : SEED_VIDEOS));
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    void reloadCatalog();
  }, [reloadCatalog]);

  // Load signed-in user's data from Supabase
  const loadUserData = useCallback(async (u: User) => {
    try {
      const [profRes, reactRes, subRes, plRes, histRes, notifRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', u.id).maybeSingle(),
        supabase.from('video_reactions').select('video_id, reaction').eq('user_id', u.id),
        supabase.from('subscriptions').select('channel_id').eq('user_id', u.id),
        supabase
          .from('playlists')
          .select('*, playlist_items(video_id, position)')
          .eq('user_id', u.id)
          .order('created_at', { ascending: true }),
        supabase
          .from('watch_history')
          .select('video_id, progress_sec, duration_sec, watched_at')
          .eq('user_id', u.id)
          .order('watched_at', { ascending: false })
          .limit(60),
        supabase
          .from('notifications')
          .select('*')
          .eq('user_id', u.id)
          .order('created_at', { ascending: false })
          .limit(30),
      ]);

      const meta = u.user_metadata || {};
      const appMeta = u.app_metadata || {};
      if (profRes.data) {
        setProfile({
          ...(profRes.data as UserProfile),
          email: u.email,
          provider: appMeta.provider,
        });
      } else {
        setProfile({
          id: u.id,
          email: u.email,
          handle: `@${(meta.full_name || meta.name || u.email?.split('@')[0] || 'user').replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}`,
          display_name: meta.full_name || meta.name || u.email?.split('@')[0] || 'TraTube User',
          avatar_url: meta.avatar_url || meta.picture || null,
          bio: '',
          youtube_connected: appMeta.provider === 'google',
          provider: appMeta.provider,
        });
      }

      if (reactRes.data) {
        const map: Record<string, 'like' | 'dislike'> = {};
        for (const r of reactRes.data) map[r.video_id] = r.reaction;
        setReactions(map);
      }
      if (subRes.data) setSubscriptions(new Set(subRes.data.map((s) => s.channel_id)));
      if (plRes.data) {
        setPlaylists(
          plRes.data.map((p: Record<string, unknown>) => ({
            id: p.id as string,
            user_id: p.user_id as string,
            name: p.name as string,
            description: (p.description as string) || '',
            slug: (p.slug as string | null) ?? null,
            visibility: p.visibility as 'public' | 'unlisted' | 'private',
            created_at: p.created_at as string,
            video_ids: Array.isArray(p.playlist_items)
              ? (p.playlist_items as { video_id: string; position: number }[])
                  .sort((a, b) => (a.position || 0) - (b.position || 0))
                  .map((it) => it.video_id)
              : [],
          }))
        );
      }
      if (histRes.data) {
        setHistory(
          histRes.data.map((h) => ({
            video_id: h.video_id,
            progress_sec: Number(h.progress_sec || 0),
            duration_sec: Number(h.duration_sec || 0),
            watched_at: h.watched_at,
          }))
        );
      }
      if (notifRes.data) setNotifications(notifRes.data as NotificationItem[]);
    } catch {
      // keep state resilient
    }
  }, []);

  useEffect(() => {
    let active = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session);
        setUser(data.session?.user ?? null);
        if (data.session?.user) void loadUserData(data.session.user);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        void loadUserData(nextSession.user);
        void reloadCatalog();
      } else {
        const g = loadGuestStore();
        setProfile(null);
        setReactions(g.reactions);
        setSubscriptions(new Set(g.subscriptions));
        setPlaylists(g.playlists);
        setNotifications([]);
        setYtSubscriptions([]);
        setYtLikedVideos([]);
        setHistory(loadGuestHistory());
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [loadUserData, reloadCatalog]);

  const allVideos = useMemo(() => {
    const base = hydrateVideos(rawVideos, channels);
    const extras = Object.values(externalVideos).filter((ext) => !base.some((b) => b.id === ext.id));
    return [...base, ...extras];
  }, [rawVideos, channels, externalVideos]);

  const videos = useMemo(() => allVideos.filter((v) => !v.is_short && v.source !== 'youtube'), [allVideos]);
  const shorts = useMemo(() => allVideos.filter((v) => v.is_short), [allVideos]);

  const getChannel = useCallback(
    (id: string) =>
      channels.find((c) => c.id === id) ||
      Object.values(externalVideos).find((v) => v.channel_id === id)?.channel,
    [channels, externalVideos]
  );

  const getChannelByHandle = useCallback(
    (handle: string) => {
      const normalized = decodeURIComponent(handle).toLowerCase();
      const withAt = normalized.startsWith('@') ? normalized : `@${normalized}`;
      return channels.find((c) => c.handle.toLowerCase() === withAt || c.id.toLowerCase() === normalized);
    },
    [channels]
  );

  const getVideo = useCallback((id: string) => allVideos.find((v) => v.id === id), [allVideos]);

  const registerExternalVideos = useCallback((items: VideoItem[]) => {
    setExternalVideos((prev) => {
      const next = { ...prev };
      for (const item of items) next[item.id] = item;
      return next;
    });
  }, []);

  const openAuthModal = useCallback((reason?: string) => {
    setAuthModalReason(reason || null);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthModalReason(null);
  }, []);

  // Auth methods
  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      try {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) return { error: error.message };
        showToast('Signed in to TraTube');
        closeAuthModal();
        return { error: null };
      } catch {
        return { error: 'Network error reaching authentication server.' };
      }
    },
    [closeAuthModal, showToast]
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string, displayName: string) => {
      try {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: displayName.trim() || email.split('@')[0] },
            emailRedirectTo: getAuthRedirectUrl(),
          },
        });
        if (error) return { error: error.message };
        if (!data.session) {
          return { error: 'Account created! Check your email inbox to confirm your account.' };
        }
        showToast('Welcome to TraTube!');
        closeAuthModal();
        return { error: null };
      } catch {
        return { error: 'Network error reaching authentication server.' };
      }
    },
    [closeAuthModal, showToast]
  );

  const signInWithYouTube = useCallback(async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: getAuthRedirectUrl(),
          scopes: GOOGLE_YOUTUBE_SCOPES,
          queryParams: { access_type: 'offline', prompt: 'consent' },
        },
      });
      if (error) return { error: error.message };
      return { error: null };
    } catch {
      return { error: 'Could not start Login with YouTube. Enable Google OAuth in Supabase Auth settings.' };
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: getAuthRedirectUrl(),
          scopes: GOOGLE_BASIC_SCOPES,
          queryParams: { prompt: 'select_account' },
        },
      });
      if (error) return { error: error.message };
      return { error: null };
    } catch {
      return { error: 'Could not start Google sign-in. Enable Google OAuth in Supabase Auth settings.' };
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut();
      showToast('Signed out');
    } catch {
      showToast('Signed out locally');
    }
  }, [showToast]);

  const getVideoReaction = useCallback(
    (videoId: string): ReactionType => reactions[videoId] ?? null,
    [reactions]
  );

  // Like / Dislike — works immediately for guests & signed-in users
  const toggleReaction = useCallback(
    async (videoId: string, type: 'like' | 'dislike') => {
      const prev = reactions[videoId] ?? null;
      const next: ReactionType = prev === type ? null : type;

      setReactions((curr) => {
        const copy = { ...curr };
        if (next) copy[videoId] = next;
        else delete copy[videoId];
        return copy;
      });
      setRawVideos((curr) =>
        curr.map((v) => {
          if (v.id !== videoId) return v;
          let likes = v.like_base_count;
          let dislikes = v.dislike_base_count;
          if (prev === 'like') likes = Math.max(0, likes - 1);
          if (prev === 'dislike') dislikes = Math.max(0, dislikes - 1);
          if (next === 'like') likes += 1;
          if (next === 'dislike') dislikes += 1;
          return { ...v, like_base_count: likes, dislike_base_count: dislikes };
        })
      );

      if (!user || videoId.startsWith('yt-')) {
        mutateGuest((g) => {
          const copy = { ...g.reactions };
          if (next) copy[videoId] = next;
          else delete copy[videoId];
          return { ...g, reactions: copy };
        });
        showToast(next === 'like' ? 'Added to Liked videos' : next === 'dislike' ? 'Dislike saved' : 'Reaction removed');
        return;
      }

      try {
        if (next) {
          await supabase
            .from('video_reactions')
            .upsert({ user_id: user.id, video_id: videoId, reaction: next });
          showToast(next === 'like' ? 'Added to Liked videos' : 'Dislike recorded');
        } else {
          await supabase
            .from('video_reactions')
            .delete()
            .eq('user_id', user.id)
            .eq('video_id', videoId);
        }
      } catch {
        showToast('Saved locally on this device');
      }
    },
    [user, reactions, mutateGuest, showToast]
  );

  // Subscribe — works immediately for guests & signed-in users
  const toggleSubscribe = useCallback(
    async (channelId: string) => {
      const isSub = subscriptions.has(channelId);
      setSubscriptions((curr) => {
        const next = new Set(curr);
        if (isSub) next.delete(channelId);
        else next.add(channelId);
        return next;
      });
      setChannels((curr) =>
        curr.map((c) =>
          c.id === channelId
            ? { ...c, subscriber_base_count: Math.max(0, c.subscriber_base_count + (isSub ? -1 : 1)) }
            : c
        )
      );

      if (!user || channelId.startsWith('yt-')) {
        mutateGuest((g) => {
          const set = new Set(g.subscriptions);
          if (isSub) set.delete(channelId);
          else set.add(channelId);
          return { ...g, subscriptions: Array.from(set) };
        });
        showToast(isSub ? 'Subscription removed' : 'Subscription added');
        return;
      }

      try {
        if (isSub) {
          await supabase.from('subscriptions').delete().eq('user_id', user.id).eq('channel_id', channelId);
          showToast('Subscription removed');
        } else {
          await supabase
            .from('subscriptions')
            .insert({ user_id: user.id, channel_id: channelId, notify_all: true });
          showToast('Subscription added');
        }
      } catch {
        showToast('Saved locally on this device');
      }
    },
    [user, subscriptions, mutateGuest, showToast]
  );

  // Watch progress & history
  const recordWatchProgress = useCallback(
    async (videoId: string, progressSec: number, durationSec: number) => {
      const now = new Date().toISOString();
      const safeProgress = Math.max(0, Math.round(progressSec * 10) / 10);
      const safeDuration = Math.max(0, Math.round(durationSec));
      const entry: WatchHistoryEntry = {
        video_id: videoId,
        progress_sec: safeProgress,
        duration_sec: safeDuration,
        watched_at: now,
      };
      setHistory((prev) => {
        const filtered = prev.filter((e) => e.video_id !== videoId);
        const next = [entry, ...filtered].slice(0, 60);
        if (!user) saveGuestHistory(next);
        return next;
      });

      if (!user || videoId.startsWith('yt-')) return;
      const last = lastProgressPush.current[videoId] || 0;
      if (Date.now() - last < 4000 && safeProgress < safeDuration - 1) return;
      lastProgressPush.current[videoId] = Date.now();
      try {
        await supabase.from('watch_history').upsert({
          user_id: user.id,
          video_id: videoId,
          progress_sec: safeProgress,
          duration_sec: safeDuration,
          watched_at: now,
        });
      } catch {
        // ignore transient network error
      }
    },
    [user]
  );

  const incrementView = useCallback((videoId: string) => {
    if (viewedThisSession.current.has(videoId) || videoId.startsWith('yt-')) return;
    viewedThisSession.current.add(videoId);
    setRawVideos((prev) =>
      prev.map((v) => (v.id === videoId ? { ...v, view_base_count: v.view_base_count + 1 } : v))
    );
    supabase.rpc('increment_video_view', { p_video_id: videoId }).then(() => {}, () => {});
  }, []);

  const removeHistoryItem = useCallback(
    async (videoId: string) => {
      setHistory((prev) => {
        const next = prev.filter((e) => e.video_id !== videoId);
        if (!user) saveGuestHistory(next);
        return next;
      });
      if (user && !videoId.startsWith('yt-')) {
        await supabase.from('watch_history').delete().eq('user_id', user.id).eq('video_id', videoId);
      }
      showToast('Removed from watch history');
    },
    [user, showToast]
  );

  const clearHistory = useCallback(async () => {
    setHistory([]);
    if (!user) saveGuestHistory([]);
    else await supabase.from('watch_history').delete().eq('user_id', user.id);
    showToast('Watch history cleared');
  }, [user, showToast]);

  // Downloads tracking
  const recordDownload = useCallback((entry: DownloadEntry) => {
    setDownloads((prev) => {
      const next = [entry, ...prev.filter((d) => d.video_id !== entry.video_id)].slice(0, 60);
      saveDownloads(next);
      return next;
    });
  }, []);

  const removeDownload = useCallback(
    (videoId: string) => {
      setDownloads((prev) => {
        const next = prev.filter((d) => d.video_id !== videoId);
        saveDownloads(next);
        return next;
      });
      showToast('Removed from Downloads list');
    },
    [showToast]
  );

  const clearDownloads = useCallback(() => {
    setDownloads([]);
    saveDownloads([]);
    showToast('Cleared Downloads list');
  }, [showToast]);

  // Playlists — works immediately for guests & signed-in users
  const createPlaylist = useCallback(
    async (name: string, description = '', visibility: 'public' | 'unlisted' | 'private' = 'private') => {
      const cleanName = name.trim();
      if (!cleanName) return null;

      if (!user) {
        const created: Playlist = {
          id: `local-${Date.now().toString(36)}`,
          user_id: 'guest',
          name: cleanName,
          description,
          slug: null,
          visibility,
          created_at: new Date().toISOString(),
          video_ids: [],
        };
        setPlaylists((prev) => [...prev, created]);
        mutateGuest((g) => ({ ...g, playlists: [...g.playlists, created] }));
        showToast(`Created "${cleanName}"`);
        return created;
      }

      try {
        const { data, error } = await supabase
          .from('playlists')
          .insert({ user_id: user.id, name: cleanName, description, visibility })
          .select()
          .single();
        if (error) throw error;
        const created: Playlist = { ...(data as Omit<Playlist, 'video_ids'>), video_ids: [] };
        setPlaylists((prev) => [...prev, created]);
        showToast(`Created "${cleanName}"`);
        return created;
      } catch {
        showToast('Could not create playlist right now');
        return null;
      }
    },
    [user, mutateGuest, showToast]
  );

  const deletePlaylist = useCallback(
    async (playlistId: string) => {
      setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
      if (!user || playlistId.startsWith('local-')) {
        mutateGuest((g) => ({ ...g, playlists: g.playlists.filter((p) => p.id !== playlistId) }));
        showToast('Playlist deleted');
        return;
      }
      await supabase.from('playlists').delete().eq('id', playlistId).eq('user_id', user.id);
      showToast('Playlist deleted');
    },
    [user, mutateGuest, showToast]
  );

  const toggleVideoInPlaylist = useCallback(
    async (playlistId: string, videoId: string) => {
      const target = playlists.find((p) => p.id === playlistId);
      if (!target) return;
      const exists = target.video_ids.includes(videoId);
      const nextList = playlists.map((p) =>
        p.id === playlistId
          ? {
              ...p,
              video_ids: exists ? p.video_ids.filter((id) => id !== videoId) : [...p.video_ids, videoId],
            }
          : p
      );
      setPlaylists(nextList);

      if (!user || playlistId.startsWith('local-')) {
        mutateGuest((g) => ({ ...g, playlists: nextList }));
        showToast(exists ? `Removed from ${target.name}` : `Saved to ${target.name}`);
        return;
      }

      try {
        if (exists) {
          await supabase.from('playlist_items').delete().eq('playlist_id', playlistId).eq('video_id', videoId);
          showToast(`Removed from ${target.name}`);
        } else {
          await supabase.from('playlist_items').insert({
            playlist_id: playlistId,
            video_id: videoId,
            position: target.video_ids.length,
          });
          showToast(`Saved to ${target.name}`);
        }
      } catch {
        showToast('Saved locally on this device');
      }
    },
    [user, playlists, mutateGuest, showToast]
  );

  // Notifications
  const markAllNotificationsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    if (user) await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id);
  }, [user]);

  const markNotificationRead = useCallback(
    async (id: string) => {
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
      if (user) await supabase.from('notifications').update({ is_read: true }).eq('id', id).eq('user_id', user.id);
    },
    [user]
  );

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  // Comments — works immediately for guests (localStorage) and syncs to Supabase when signed in
  const fetchComments = useCallback(
    async (videoId: string): Promise<{ comments: CommentItem[]; likedIds: Set<string> }> => {
      if (videoId.startsWith('yt-')) return { comments: [], likedIds: new Set() };
      const g = loadGuestStore();
      const guestComments = g.comments[videoId] || [];
      const deletedSet = new Set(g.deletedCommentIds);

      try {
        const { data, error } = await supabase
          .from('comments')
          .select('*')
          .eq('video_id', videoId)
          .order('is_pinned', { ascending: false })
          .order('created_at', { ascending: false });
        if (error) throw error;
        let likedIds = new Set<string>(g.likedCommentIds);
        if (user && data && data.length > 0) {
          const ids = data.map((c) => c.id);
          const { data: likes } = await supabase
            .from('comment_likes')
            .select('comment_id')
            .eq('user_id', user.id)
            .in('comment_id', ids);
          if (likes) likedIds = new Set(likes.map((l) => l.comment_id));
        }
        const merged = [...guestComments, ...((data || []) as CommentItem[])].filter(
          (c) => !deletedSet.has(c.id)
        );
        return { comments: merged, likedIds };
      } catch {
        const fallback = [...guestComments, ...SEED_COMMENTS.filter((c) => c.video_id === videoId)].filter(
          (c) => !deletedSet.has(c.id)
        );
        return { comments: fallback, likedIds: new Set(g.likedCommentIds) };
      }
    },
    [user]
  );

  const postComment = useCallback(
    async (videoId: string, body: string, parentId: string | null = null) => {
      const clean = body.trim();
      if (!clean) return null;

      if (!user) {
        const localComment: CommentItem = {
          id: `local-c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
          video_id: videoId,
          user_id: 'guest',
          parent_id: parentId,
          author_name: 'You (Guest)',
          author_handle: '@you',
          author_avatar: null,
          author_color: '#0f0f0f',
          body: clean,
          like_base_count: 0,
          is_pinned: false,
          created_at: new Date().toISOString(),
        };
        mutateGuest((g) => ({
          ...g,
          comments: {
            ...g.comments,
            [videoId]: [localComment, ...(g.comments[videoId] || [])],
          },
        }));
        showToast('Comment posted');
        return localComment;
      }

      const authorName = profile?.display_name || user.email?.split('@')[0] || 'TraTube User';
      const authorHandle = profile?.handle || '@user';
      try {
        const { data, error } = await supabase
          .from('comments')
          .insert({
            video_id: videoId,
            user_id: user.id,
            parent_id: parentId,
            author_name: authorName,
            author_handle: authorHandle,
            author_avatar: profile?.avatar_url || null,
            author_color: '#0f0f0f',
            body: clean,
          })
          .select()
          .single();
        if (error) throw error;
        showToast('Comment posted');
        return data as CommentItem;
      } catch {
        showToast('Could not post comment right now.');
        return null;
      }
    },
    [user, profile, mutateGuest, showToast]
  );

  const deleteComment = useCallback(
    async (commentId: string) => {
      if (!user || commentId.startsWith('local-c-')) {
        mutateGuest((g) => {
          const nextComments: Record<string, CommentItem[]> = {};
          for (const [vid, list] of Object.entries(g.comments)) {
            nextComments[vid] = list.filter((c) => c.id !== commentId && c.parent_id !== commentId);
          }
          return {
            ...g,
            comments: nextComments,
            deletedCommentIds: [...g.deletedCommentIds, commentId],
          };
        });
        showToast('Comment deleted');
        return true;
      }
      try {
        const { error } = await supabase.from('comments').delete().eq('id', commentId).eq('user_id', user.id);
        if (error) throw error;
        showToast('Comment deleted');
        return true;
      } catch {
        showToast('Could not delete comment');
        return false;
      }
    },
    [user, mutateGuest, showToast]
  );

  const toggleCommentLike = useCallback(
    async (commentId: string, currentlyLiked: boolean) => {
      if (!user || commentId.startsWith('local-c-')) {
        mutateGuest((g) => {
          const set = new Set(g.likedCommentIds);
          if (currentlyLiked) set.delete(commentId);
          else set.add(commentId);
          return { ...g, likedCommentIds: Array.from(set) };
        });
        return !currentlyLiked;
      }
      try {
        if (currentlyLiked) {
          await supabase.from('comment_likes').delete().eq('user_id', user.id).eq('comment_id', commentId);
          return false;
        }
        await supabase.from('comment_likes').insert({ user_id: user.id, comment_id: commentId });
        return true;
      } catch {
        return currentlyLiked;
      }
    },
    [user, mutateGuest]
  );

  // Storage uploads
  const uploadMediaFile = useCallback(
    async (bucket: 'videos' | 'thumbnails', file: File) => {
      if (!user) return { url: null, error: 'Please sign in to upload media to cloud storage.' };
      const ext = file.name.split('.').pop()?.toLowerCase() || (bucket === 'videos' ? 'mp4' : 'jpg');
      const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      try {
        const { error } = await supabase.storage.from(bucket).upload(path, file, {
          cacheControl: '31536000',
          upsert: false,
        });
        if (error) return { url: null, error: error.message };
        const { data } = supabase.storage.from(bucket).getPublicUrl(path);
        return { url: data.publicUrl, error: null };
      } catch {
        return { url: null, error: 'Upload failed. Check your connection and file size.' };
      }
    },
    [user]
  );

  const publishVideo = useCallback(
    async (input: {
      title: string;
      description: string;
      category: string;
      tags: string[];
      isShort: boolean;
      thumbnailUrl: string;
      videoUrlHd: string;
      videoUrlSd?: string | null;
      videoUrlWebm?: string | null;
      youtubeVideoId?: string | null;
      durationSec: number;
      visibility: 'public' | 'unlisted' | 'private';
    }) => {
      if (!user) return { video: null, error: 'Sign in first to upload or publish videos.' };
      const myChannelId = `ch-${user.id.replace(/-/g, '').slice(0, 12)}`;
      const videoId = input.youtubeVideoId
        ? `yt-imp-${input.youtubeVideoId}-${Date.now().toString(36)}`
        : `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

      try {
        const existingCh = channels.find((c) => c.id === myChannelId);
        if (!existingCh) {
          const chName = profile?.display_name || user.email?.split('@')[0] || 'Creator';
          const chHandle = profile?.handle || `@creator_${user.id.slice(0, 4)}`;
          await supabase.from('channels').upsert({
            id: myChannelId,
            owner_id: user.id,
            handle: chHandle,
            name: chName,
            avatar_url: profile?.avatar_url || null,
            avatar_color: '#0f0f0f',
            description: 'Creator channel on TraTube.',
            verified: false,
            subscriber_base_count: 0,
            location: '',
          });
        }

        const { data, error } = await supabase
          .from('videos')
          .insert({
            id: videoId,
            channel_id: myChannelId,
            owner_id: user.id,
            title: input.title.trim(),
            description: input.description.trim(),
            category: input.category,
            tags: input.tags,
            is_short: input.isShort,
            thumbnail_url: input.thumbnailUrl,
            video_url_hd: input.videoUrlHd,
            video_url_sd: input.videoUrlSd || null,
            video_url_webm: input.videoUrlWebm || null,
            youtube_video_id: input.youtubeVideoId || null,
            duration_sec: Math.max(0, Math.round(input.durationSec || 0)),
            visibility: input.visibility,
          })
          .select()
          .single();

        if (error) return { video: null, error: error.message };
        await reloadCatalog();
        showToast('Video published to TraTube');
        return { video: data as VideoItem, error: null };
      } catch {
        return { video: null, error: 'Failed to save video to Supabase.' };
      }
    },
    [user, channels, profile, reloadCatalog, showToast]
  );

  const deleteVideo = useCallback(
    async (videoId: string) => {
      if (!user) return { error: 'Sign in required' };
      try {
        const { error } = await supabase.from('videos').delete().eq('id', videoId).eq('owner_id', user.id);
        if (error) return { error: error.message };
        setRawVideos((prev) => prev.filter((v) => v.id !== videoId));
        showToast('Video deleted');
        return { error: null };
      } catch {
        return { error: 'Failed to delete video.' };
      }
    },
    [user, showToast]
  );

  const setYouTubeApiKeyValue = useCallback(
    (key: string) => {
      saveYouTubeApiKey(key);
      setYoutubeApiKey(key.trim());
      showToast(key.trim() ? 'YouTube API key saved' : 'YouTube API key cleared');
    },
    [showToast]
  );

  const providerToken = session?.provider_token ?? null;

  const syncYouTubeAccount = useCallback(async () => {
    if (!providerToken) {
      setYtSyncError('Login with YouTube first to sync your YouTube subscriptions and liked videos.');
      return;
    }
    setYtSyncing(true);
    setYtSyncError(null);
    try {
      const [subs, liked] = await Promise.all([
        fetchUserYouTubeSubscriptions(providerToken),
        fetchUserYouTubeLikedVideos(providerToken),
      ]);
      setYtSubscriptions(subs);
      setYtLikedVideos(liked);
      registerExternalVideos(liked);
      showToast(`Synced ${subs.length} subscriptions & ${liked.length} liked videos from YouTube`);
    } catch (err) {
      setYtSyncError(err instanceof Error ? err.message : 'Failed to sync YouTube data.');
    } finally {
      setYtSyncing(false);
    }
  }, [providerToken, registerExternalVideos, showToast]);

  const openSaveModal = useCallback((videoId: string) => setSaveModalVideoId(videoId), []);
  const closeSaveModal = useCallback(() => setSaveModalVideoId(null), []);
  const openShareModal = useCallback(
    (target: { videoId: string; title: string; currentTime?: number }) => setShareModalTarget(target),
    []
  );
  const closeShareModal = useCallback(() => setShareModalTarget(null), []);
  const openDownloadModal = useCallback((video: VideoItem) => setDownloadModalVideo(video), []);
  const closeDownloadModal = useCallback(() => setDownloadModalVideo(null), []);

  const value: AppContextValue = {
    theme,
    resolvedTheme,
    setTheme,
    toggleTheme,
    loadingCatalog,
    supabaseOnline,
    catalogError,
    reloadCatalog,
    channels,
    videos,
    shorts,
    allVideos,
    getChannel,
    getChannelByHandle,
    getVideo,
    registerExternalVideos,
    user,
    session,
    profile,
    authLoading,
    signInWithEmail,
    signUpWithEmail,
    signInWithYouTube,
    signInWithGoogle,
    signOut,
    reactions,
    subscriptions,
    playlists,
    history,
    downloads,
    notifications,
    unreadNotificationCount,
    toggleReaction,
    toggleSubscribe,
    recordWatchProgress,
    incrementView,
    removeHistoryItem,
    clearHistory,
    recordDownload,
    removeDownload,
    clearDownloads,
    createPlaylist,
    deletePlaylist,
    toggleVideoInPlaylist,
    markAllNotificationsRead,
    markNotificationRead,
    fetchComments,
    postComment,
    deleteComment,
    toggleCommentLike,
    publishVideo,
    deleteVideo,
    uploadMediaFile,
    youtubeApiKey,
    setYouTubeApiKeyValue,
    providerToken,
    ytSubscriptions,
    ytLikedVideos,
    ytSyncError,
    ytSyncing,
    syncYouTubeAccount,
    canInstallApp: Boolean(installPrompt),
    isAppInstalled,
    triggerInstallApp,
    installModalOpen,
    openInstallModal: () => setInstallModalOpen(true),
    closeInstallModal: () => setInstallModalOpen(false),
    authModalOpen,
    authModalReason,
    openAuthModal,
    closeAuthModal,
    saveModalVideoId,
    openSaveModal,
    closeSaveModal,
    shareModalTarget,
    openShareModal,
    closeShareModal,
    downloadModalVideo,
    openDownloadModal,
    closeDownloadModal,
    showToast,
    getVideoReaction,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
      <div
        className="fixed bottom-20 md:bottom-6 left-4 md:left-6 z-[100] flex flex-col gap-2 pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto rounded-lg bg-[#0F0F0F] text-white dark:bg-white dark:text-[#0F0F0F] px-4 py-2.5 text-sm font-medium shadow-xl border border-black/10 dark:border-white/10"
          >
            {t.text}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
