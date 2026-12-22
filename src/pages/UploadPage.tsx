import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Film,
  Link2,
  Loader2,
  Trash2,
  Upload,
  PlaySquare,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { extractYouTubeId } from '../lib/format';

const UPLOAD_CATEGORIES = ['Movies', 'Gaming', 'Music', 'Tech', 'For You'];

export const UploadPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, allVideos, openAuthModal, uploadMediaFile, publishVideo, deleteVideo } = useApp();

  const [tab, setTab] = useState<'file' | 'youtube'>('file');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Tech');
  const [tagsText, setTagsText] = useState('');
  const [isShort, setIsShort] = useState(false);
  const [visibility, setVisibility] = useState<'public' | 'unlisted' | 'private'>('public');

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const detectedYtId = extractYouTubeId(youtubeUrl);
  const myVideos = user ? allVideos.filter((v) => v.owner_id === user.id) : [];

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-6 py-24 text-center space-y-4">
        <Upload className="w-14 h-14 mx-auto text-[var(--text-secondary)]" />
        <h1 className="text-2xl font-bold">Creator Studio</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Sign in to upload real MP4/WebM videos to Supabase Storage or import YouTube links to TraTube.
        </p>
        <button
          type="button"
          onClick={() => openAuthModal('Sign in to upload or import videos.')}
          className="px-6 h-10 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] text-sm font-semibold"
        >
          Sign in
        </button>
      </div>
    );
  }

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Enter a video title.');
      return;
    }

    setSubmitting(true);
    try {
      const tags = tagsText
        .split(',')
        .map((t) => t.trim().replace(/^#/, ''))
        .filter(Boolean);

      if (tab === 'youtube') {
        if (!detectedYtId) {
          setError('Paste a valid YouTube URL or 11-character video ID.');
          setSubmitting(false);
          return;
        }
        const res = await publishVideo({
          title,
          description,
          category,
          tags,
          isShort,
          thumbnailUrl: `https://i.ytimg.com/vi/${detectedYtId}/hqdefault.jpg`,
          videoUrlHd: '',
          youtubeVideoId: detectedYtId,
          durationSec: isShort ? 30 : 0,
          visibility,
        });
        if (res.error) setError(res.error);
        else if (res.video) navigate(`/watch/${encodeURIComponent(res.video.id)}`);
        return;
      }

      // Direct upload or URL
      let finalVideoUrl = videoUrl.trim();
      if (videoFile) {
        const up = await uploadMediaFile('videos', videoFile);
        if (up.error || !up.url) {
          setError(up.error || 'Video upload failed.');
          setSubmitting(false);
          return;
        }
        finalVideoUrl = up.url;
      }
      if (!finalVideoUrl) {
        setError('Select an MP4/WebM file or paste a direct video URL.');
        setSubmitting(false);
        return;
      }

      let finalThumbUrl = '/media/thumbs/01.jpg';
      if (thumbFile) {
        const up = await uploadMediaFile('thumbnails', thumbFile);
        if (up.error || !up.url) {
          setError(up.error || 'Thumbnail upload failed.');
          setSubmitting(false);
          return;
        }
        finalThumbUrl = up.url;
      }

      const res = await publishVideo({
        title,
        description,
        category,
        tags,
        isShort,
        thumbnailUrl: finalThumbUrl,
        videoUrlHd: finalVideoUrl,
        durationSec: 0,
        visibility,
      });
      if (res.error) setError(res.error);
      else if (res.video) navigate(`/watch/${encodeURIComponent(res.video.id)}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.02em]">Create &amp; Publish</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Upload video files to Supabase Storage or import any real YouTube video URL.
        </p>
      </div>

      <div className="inline-flex rounded-full bg-[var(--bg-chip)] p-1">
        <button
          type="button"
          onClick={() => setTab('file')}
          className={`px-4 h-9 rounded-full text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
            tab === 'file' ? 'bg-[var(--bg)] shadow text-[var(--text)]' : 'text-[var(--text-secondary)]'
          }`}
        >
          <Film className="w-4 h-4" /> Upload Video / URL
        </button>
        <button
          type="button"
          onClick={() => setTab('youtube')}
          className={`px-4 h-9 rounded-full text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
            tab === 'youtube' ? 'bg-[var(--bg)] shadow text-[var(--text)]' : 'text-[var(--text-secondary)]'
          }`}
        >
          <PlaySquare className="w-4 h-4" /> Import YouTube Video
        </button>
      </div>

      <form onSubmit={handlePublish} className="rounded-2xl border border-[var(--border)] p-5 sm:p-6 space-y-5">
        {tab === 'file' ? (
          <div className="space-y-4">
            <label className="block">
              <span className="text-sm font-semibold block mb-1.5">Video file (MP4 / WebM, max 50MB)</span>
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[#0F0F0F] file:text-white dark:file:bg-white dark:file:text-[#0F0F0F] cursor-pointer"
              />
            </label>
            <div>
              <span className="text-xs text-[var(--text-secondary)] block mb-1">Or paste a direct MP4/WebM URL</span>
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://example.com/video.mp4"
                className="w-full h-10 px-3.5 rounded-xl bg-[var(--bg-chip)] outline-none text-sm"
              />
            </div>
            <label className="block">
              <span className="text-sm font-semibold block mb-1.5">Custom thumbnail (optional)</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setThumbFile(e.target.files?.[0] || null)}
                className="w-full text-sm file:mr-4 file:py-1.5 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-[var(--bg-chip)] cursor-pointer"
              />
            </label>
          </div>
        ) : (
          <div className="space-y-3">
            <label className="block">
              <span className="text-sm font-semibold flex items-center gap-1.5 mb-1.5">
                <Link2 className="w-4 h-4" /> YouTube URL or Video ID
              </span>
              <input
                type="text"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                className="w-full h-11 px-4 rounded-xl bg-[var(--bg-chip)] outline-none text-sm"
              />
            </label>
            {detectedYtId && (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--bg-chip)]">
                <img
                  src={`https://i.ytimg.com/vi/${detectedYtId}/mqdefault.jpg`}
                  alt="YouTube preview"
                  className="w-32 aspect-video rounded-lg object-cover shrink-0"
                />
                <div className="text-xs">
                  <p className="font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Valid YouTube ID: {detectedYtId}
                  </p>
                  <p className="text-[var(--text-secondary)] mt-1">
                    Will stream inside TraTube using the official YouTube privacy-enhanced player.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block sm:col-span-2">
            <span className="text-sm font-semibold block mb-1.5">Title</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give your video a clear, memorable title"
              required
              className="w-full h-11 px-4 rounded-xl bg-[var(--bg-chip)] outline-none text-sm"
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="text-sm font-semibold block mb-1.5">Description</span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Tell viewers about your video..."
              className="w-full p-3.5 rounded-xl bg-[var(--bg-chip)] outline-none text-sm resize-y"
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold block mb-1.5">Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-chip)] outline-none text-sm"
            >
              {UPLOAD_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-semibold block mb-1.5">Visibility</span>
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as 'public' | 'unlisted' | 'private')}
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-chip)] outline-none text-sm"
            >
              <option value="public">Public</option>
              <option value="unlisted">Unlisted</option>
              <option value="private">Private</option>
            </select>
          </label>
          <label className="block sm:col-span-2">
            <span className="text-sm font-semibold block mb-1.5">Tags (comma separated)</span>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="music, tutorial, cambodia"
              className="w-full h-10 px-4 rounded-xl bg-[var(--bg-chip)] outline-none text-sm"
            />
          </label>
          <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isShort}
              onChange={(e) => setIsShort(e.target.checked)}
              className="w-4 h-4 accent-[#0F0F0F] dark:accent-white"
            />
            Publish as vertical Short (9:16)
          </label>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl bg-red-500/10 border border-red-500/30 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 h-11 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] font-semibold text-sm inline-flex items-center gap-2 disabled:opacity-60"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {submitting ? 'Publishing...' : 'Publish video'}
          </button>
        </div>
      </form>

      {/* Your published videos */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold">Your uploads ({myVideos.length})</h2>
        {myVideos.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">Videos you publish will appear here.</p>
        ) : (
          <div className="space-y-3">
            {myVideos.map((v) => (
              <div
                key={v.id}
                className="flex items-center gap-4 p-3 rounded-2xl border border-[var(--border)]"
              >
                <Link to={`/watch/${encodeURIComponent(v.id)}`} className="w-28 aspect-video rounded-lg overflow-hidden shrink-0">
                  <img src={v.thumbnail_url} alt="" className="w-full h-full object-cover" />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link to={`/watch/${encodeURIComponent(v.id)}`} className="font-bold text-sm truncate block">
                    {v.title}
                  </Link>
                  <p className="text-xs text-[var(--text-secondary)] capitalize mt-0.5">
                    {v.visibility} · {v.youtube_video_id ? 'YouTube import' : 'Supabase video'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void deleteVideo(v.id)}
                  className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-red-500/10 text-[var(--text-secondary)] hover:text-red-500"
                  aria-label="Delete video"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
