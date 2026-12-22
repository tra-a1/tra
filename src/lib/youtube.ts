import type { VideoItem, YouTubeSubscription } from '../types';
import { parseIsoDuration } from './format';

const YT_KEY_STORAGE = 'tratube.youtube_api_key';

export function getYouTubeApiKey(): string {
  const envKey = import.meta.env.VITE_YOUTUBE_API_KEY || '';
  if (envKey) return envKey;
  try {
    return localStorage.getItem(YT_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function saveYouTubeApiKey(key: string) {
  try {
    if (key.trim()) localStorage.setItem(YT_KEY_STORAGE, key.trim());
    else localStorage.removeItem(YT_KEY_STORAGE);
  } catch {
    // ignore storage errors
  }
}

export async function searchYouTubeVideos(query: string, apiKey = getYouTubeApiKey()): Promise<VideoItem[]> {
  if (!apiKey || !query.trim()) return [];
  const searchUrl = new URL('https://www.googleapis.com/youtube/v3/search');
  searchUrl.searchParams.set('part', 'snippet');
  searchUrl.searchParams.set('type', 'video');
  searchUrl.searchParams.set('maxResults', '12');
  searchUrl.searchParams.set('q', query);
  searchUrl.searchParams.set('key', apiKey);

  const res = await fetch(searchUrl.toString());
  if (!res.ok) throw new Error('YouTube search request failed. Check your API key quota or restrictions.');
  const data = await res.json();
  const ids = (data.items || []).map((i: { id?: { videoId?: string } }) => i.id?.videoId).filter(Boolean);
  if (!ids.length) return [];

  const detailsUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
  detailsUrl.searchParams.set('part', 'snippet,contentDetails,statistics');
  detailsUrl.searchParams.set('id', ids.join(','));
  detailsUrl.searchParams.set('key', apiKey);

  const dRes = await fetch(detailsUrl.toString());
  if (!dRes.ok) throw new Error('Failed to load YouTube video details.');
  const dData = await dRes.json();

  return (dData.items || []).map(mapYouTubeItemToVideo);
}

export async function fetchYouTubeTrending(apiKey = getYouTubeApiKey()): Promise<VideoItem[]> {
  if (!apiKey) return [];
  const url = new URL('https://www.googleapis.com/youtube/v3/videos');
  url.searchParams.set('part', 'snippet,contentDetails,statistics');
  url.searchParams.set('chart', 'mostPopular');
  url.searchParams.set('maxResults', '12');
  url.searchParams.set('key', apiKey);
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error('Could not fetch live YouTube feed.');
  const data = await res.json();
  return (data.items || []).map(mapYouTubeItemToVideo);
}

export async function fetchUserYouTubeSubscriptions(providerToken: string): Promise<YouTubeSubscription[]> {
  const url = new URL('https://www.googleapis.com/youtube/v3/subscriptions');
  url.searchParams.set('part', 'snippet');
  url.searchParams.set('mine', 'true');
  url.searchParams.set('maxResults', '25');
  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${providerToken}` },
  });
  if (!res.ok) throw new Error('Unable to read YouTube subscriptions. Ensure YouTube Data API v3 is enabled and you granted read access.');
  const data = await res.json();
  return (data.items || []).map((item: {
    snippet: {
      title: string;
      description: string;
      resourceId?: { channelId?: string };
      thumbnails?: { default?: { url?: string }; medium?: { url?: string } };
    };
  }) => ({
    channelId: item.snippet.resourceId?.channelId || '',
    title: item.snippet.title,
    description: item.snippet.description || '',
    thumbnail: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url || '',
  }));
}

export async function fetchUserYouTubeLikedVideos(providerToken: string): Promise<VideoItem[]> {
  const url = new URL('https://www.googleapis.com/youtube/v3/videos');
  url.searchParams.set('part', 'snippet,contentDetails,statistics');
  url.searchParams.set('myRating', 'like');
  url.searchParams.set('maxResults', '20');
  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${providerToken}` },
  });
  if (!res.ok) throw new Error('Unable to read your liked YouTube videos.');
  const data = await res.json();
  return (data.items || []).map(mapYouTubeItemToVideo);
}

function mapYouTubeItemToVideo(item: {
  id: string;
  snippet: {
    title: string;
    description?: string;
    channelId: string;
    channelTitle: string;
    publishedAt: string;
    tags?: string[];
    thumbnails?: { high?: { url?: string }; medium?: { url?: string }; maxres?: { url?: string } };
  };
  contentDetails?: { duration?: string };
  statistics?: { viewCount?: string; likeCount?: string };
}): VideoItem {
  const duration = parseIsoDuration(item.contentDetails?.duration || 'PT0S');
  const thumb =
    item.snippet.thumbnails?.maxres?.url ||
    item.snippet.thumbnails?.high?.url ||
    item.snippet.thumbnails?.medium?.url ||
    `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`;
  return {
    id: `yt-${item.id}`,
    channel_id: `yt-${item.snippet.channelId}`,
    title: item.snippet.title,
    description: item.snippet.description || '',
    category: 'YouTube',
    tags: item.snippet.tags || ['youtube'],
    is_short: duration > 0 && duration <= 60,
    thumbnail_url: thumb,
    video_url_hd: '',
    youtube_video_id: item.id,
    duration_sec: duration,
    view_base_count: Number(item.statistics?.viewCount || 0),
    like_base_count: Number(item.statistics?.likeCount || 0),
    dislike_base_count: 0,
    chapters: [],
    captions: [],
    published_at: item.snippet.publishedAt,
    visibility: 'public',
    source: 'youtube',
    channel: {
      id: `yt-${item.snippet.channelId}`,
      handle: `@${item.snippet.channelTitle.replace(/\s+/g, '')}`,
      name: item.snippet.channelTitle,
      avatar_color: '#0f0f0f',
      description: 'Live YouTube channel fetched via YouTube Data API v3.',
      verified: true,
      subscriber_base_count: 0,
      location: 'YouTube',
      joined_at: item.snippet.publishedAt,
    },
  };
}
