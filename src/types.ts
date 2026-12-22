export interface Chapter {
  time: number;
  title: string;
}

export interface CaptionCue {
  start: number;
  end: number;
  text: string;
}

export interface Channel {
  id: string;
  owner_id?: string | null;
  handle: string;
  name: string;
  avatar_url?: string | null;
  avatar_color: string;
  banner_url?: string | null;
  description: string;
  verified: boolean;
  subscriber_base_count: number;
  location: string;
  joined_at: string;
}

export interface VideoItem {
  id: string;
  channel_id: string;
  owner_id?: string | null;
  title: string;
  description: string;
  category: string;
  tags: string[];
  is_short: boolean;
  thumbnail_url: string;
  video_url_hd: string;
  video_url_sd?: string | null;
  video_url_webm?: string | null;
  youtube_video_id?: string | null;
  duration_sec: number;
  view_base_count: number;
  like_base_count: number;
  dislike_base_count: number;
  chapters: Chapter[];
  captions: CaptionCue[];
  published_at: string;
  visibility: 'public' | 'unlisted' | 'private';
  source?: 'tratube' | 'youtube';
  channel?: Channel;
}

export interface CommentItem {
  id: string;
  video_id: string;
  user_id?: string | null;
  parent_id?: string | null;
  author_name: string;
  author_handle?: string | null;
  author_avatar?: string | null;
  author_color: string;
  body: string;
  like_base_count: number;
  is_pinned: boolean;
  created_at: string;
}

export interface Playlist {
  id: string;
  user_id: string;
  name: string;
  description: string;
  slug?: string | null;
  visibility: 'public' | 'unlisted' | 'private';
  created_at: string;
  video_ids: string[];
}

export interface WatchHistoryEntry {
  video_id: string;
  progress_sec: number;
  duration_sec: number;
  watched_at: string;
}

export interface DownloadEntry {
  video_id: string;
  title: string;
  quality: string;
  file_url: string;
  thumbnail_url: string;
  downloaded_at: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  video_id?: string | null;
  channel_id?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface UserProfile {
  id: string;
  email?: string;
  handle: string;
  display_name: string;
  avatar_url?: string | null;
  bio: string;
  youtube_connected: boolean;
  provider?: string;
}

export type ThemeMode = 'light' | 'dark' | 'system';

export type ReactionType = 'like' | 'dislike' | null;

export interface YouTubeSubscription {
  channelId: string;
  title: string;
  description: string;
  thumbnail: string;
}
