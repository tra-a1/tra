import React, { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Captions,
  Check,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RectangleHorizontal,
  RotateCcw,
  Settings,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { VideoItem } from '../types';
import { formatDuration } from '../lib/format';

export interface VideoPlayerHandle {
  seekTo: (sec: number) => void;
  getCurrentTime: () => number;
}

interface VideoPlayerProps {
  video: VideoItem;
  nextVideo?: VideoItem;
  initialTime?: number;
  theater: boolean;
  onToggleTheater: () => void;
  onPlayNext?: () => void;
  onProgress?: (current: number, duration: number) => void;
  onStarted?: () => void;
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

export const VideoPlayer = React.forwardRef<VideoPlayerHandle, VideoPlayerProps>(
  ({ video, nextVideo, initialTime = 0, theater, onToggleTheater, onPlayNext, onProgress, onStarted }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const hideTimer = useRef<number | null>(null);
    const startedFired = useRef(false);
    const restoredRef = useRef(false);
    const seekPending = useRef<number | null>(null);
    const resumePlayAfterSwitch = useRef(false);

    const [playing, setPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(video.duration_sec || 0);
    const [bufferedEnd, setBufferedEnd] = useState(0);
    const [volume, setVolume] = useState(1);
    const [muted, setMuted] = useState(false);
    const [playbackRate, setPlaybackRate] = useState(1);
    const [quality, setQuality] = useState<'auto' | 'hd' | 'sd'>('auto');
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [showControls, setShowControls] = useState(true);
    const [buffering, setBuffering] = useState(false);
    const [errorText, setErrorText] = useState<string | null>(null);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [settingsTab, setSettingsTab] = useState<'main' | 'speed' | 'quality'>('main');
    const [captionsOn, setCaptionsOn] = useState(false);
    const [hoverTime, setHoverTime] = useState<number | null>(null);
    const [hoverX, setHoverX] = useState(0);
    const [ended, setEnded] = useState(false);
    const [autoplay, setAutoplay] = useState(true);
    const [countdown, setCountdown] = useState(5);
    const [resumeBanner, setResumeBanner] = useState<string | null>(null);
    const [centerPulse, setCenterPulse] = useState<'play' | 'pause' | null>(null);
    const [videoKey, setVideoKey] = useState(0);

    const hasSd = Boolean(video.video_url_sd);
    const activeSources = useMemo(() => {
      if (quality === 'sd' && video.video_url_sd) {
        return [{ src: video.video_url_sd, type: 'video/mp4' }];
      }
      const list: { src: string; type: string }[] = [];
      if (video.video_url_hd) list.push({ src: video.video_url_hd, type: 'video/mp4' });
      if (video.video_url_webm) list.push({ src: video.video_url_webm, type: 'video/webm' });
      return list;
    }, [quality, video.video_url_hd, video.video_url_sd, video.video_url_webm]);

    // Reset state when switching to a different video
    useEffect(() => {
      startedFired.current = false;
      restoredRef.current = false;
      setPlaying(false);
      setCurrentTime(0);
      setDuration(video.duration_sec || 0);
      setBufferedEnd(0);
      setEnded(false);
      setErrorText(null);
      setBuffering(false);
      setSettingsOpen(false);
      setSettingsTab('main');
      setResumeBanner(null);
      setQuality('auto');
      setVideoKey((k) => k + 1);
    }, [video.id, video.duration_sec]);

    const seekTo = useCallback((sec: number) => {
      const el = videoRef.current;
      if (!el) return;
      const clamped = Math.max(0, Math.min(el.duration || duration || sec, sec));
      el.currentTime = clamped;
      setCurrentTime(clamped);
      setEnded(false);
    }, [duration]);

    useImperativeHandle(ref, () => ({
      seekTo,
      getCurrentTime: () => videoRef.current?.currentTime || currentTime,
    }), [seekTo, currentTime]);

    const flashPulse = (kind: 'play' | 'pause') => {
      setCenterPulse(kind);
      window.setTimeout(() => setCenterPulse((curr) => (curr === kind ? null : curr)), 450);
    };

    const scheduleHide = useCallback(() => {
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
      setShowControls(true);
      if (playing && !settingsOpen && !ended) {
        hideTimer.current = window.setTimeout(() => setShowControls(false), 2600);
      }
    }, [playing, settingsOpen, ended]);

    useEffect(() => {
      scheduleHide();
      return () => {
        if (hideTimer.current) window.clearTimeout(hideTimer.current);
      };
    }, [playing, settingsOpen, ended, scheduleHide]);

    const togglePlay = useCallback(() => {
      const el = videoRef.current;
      if (!el) return;
      if (ended) {
        el.currentTime = 0;
        setEnded(false);
      }
      if (el.paused) {
        el.play().then(() => flashPulse('play')).catch(() => {});
      } else {
        el.pause();
        flashPulse('pause');
      }
    }, [ended]);

    const toggleMute = useCallback(() => {
      const el = videoRef.current;
      if (!el) return;
      if (el.muted || el.volume === 0) {
        el.muted = false;
        if (el.volume === 0) {
          el.volume = 0.7;
          setVolume(0.7);
        }
        setMuted(false);
      } else {
        el.muted = true;
        setMuted(true);
      }
    }, []);

    const changeVolume = (val: number) => {
      const el = videoRef.current;
      if (!el) return;
      const clamped = Math.max(0, Math.min(1, val));
      el.volume = clamped;
      el.muted = clamped === 0;
      setVolume(clamped);
      setMuted(clamped === 0);
    };

    const changeSpeed = (rate: number) => {
      const el = videoRef.current;
      if (el) el.playbackRate = rate;
      setPlaybackRate(rate);
      setSettingsTab('main');
    };

    const changeQuality = (nextQ: 'auto' | 'hd' | 'sd') => {
      if (nextQ === quality) {
        setSettingsTab('main');
        return;
      }
      const el = videoRef.current;
      if (el) {
        seekPending.current = el.currentTime;
        resumePlayAfterSwitch.current = !el.paused;
      }
      setQuality(nextQ);
      setVideoKey((k) => k + 1);
      setSettingsTab('main');
      setSettingsOpen(false);
    };

    const toggleFullscreen = useCallback(async () => {
      const host = containerRef.current;
      if (!host) return;
      try {
        if (!document.fullscreenElement) await host.requestFullscreen();
        else await document.exitFullscreen();
      } catch {
        // ignore
      }
    }, []);

    const togglePiP = async () => {
      const el = videoRef.current;
      if (!el || !('pictureInPictureEnabled' in document)) return;
      try {
        if (document.pictureInPictureElement) await document.exitPictureInPicture();
        else await el.requestPictureInPicture();
      } catch {
        // ignore
      }
    };

    useEffect(() => {
      const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
      document.addEventListener('fullscreenchange', onFs);
      return () => document.removeEventListener('fullscreenchange', onFs);
    }, []);

    // Up-next countdown
    useEffect(() => {
      if (!ended || !autoplay || !nextVideo || !onPlayNext) return;
      setCountdown(5);
      const id = window.setInterval(() => {
        setCountdown((c) => {
          if (c <= 1) {
            window.clearInterval(id);
            onPlayNext();
            return 0;
          }
          return c - 1;
        });
      }, 1000);
      return () => window.clearInterval(id);
    }, [ended, autoplay, nextVideo, onPlayNext]);

    // Keyboard shortcuts
    useEffect(() => {
      if (video.youtube_video_id) return;
      const onKey = (e: KeyboardEvent) => {
        const target = e.target as HTMLElement | null;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
          return;
        }
        const key = e.key.toLowerCase();
        if (key === ' ' || key === 'k') {
          e.preventDefault();
          togglePlay();
        } else if (key === 'm') {
          e.preventDefault();
          toggleMute();
        } else if (key === 'f') {
          e.preventDefault();
          void toggleFullscreen();
        } else if (key === 't') {
          e.preventDefault();
          onToggleTheater();
        } else if (key === 'c') {
          setCaptionsOn((v) => !v);
        } else if (key === 'arrowleft') {
          e.preventDefault();
          seekTo((videoRef.current?.currentTime || 0) - 5);
        } else if (key === 'arrowright') {
          e.preventDefault();
          seekTo((videoRef.current?.currentTime || 0) + 5);
        } else if (key === 'j') {
          seekTo((videoRef.current?.currentTime || 0) - 10);
        } else if (key === 'l') {
          seekTo((videoRef.current?.currentTime || 0) + 10);
        } else if (key === 'arrowup') {
          e.preventDefault();
          changeVolume((videoRef.current?.volume ?? 1) + 0.1);
        } else if (key === 'arrowdown') {
          e.preventDefault();
          changeVolume((videoRef.current?.volume ?? 1) - 0.1);
        } else if (e.shiftKey && key === 'n' && onPlayNext) {
          onPlayNext();
        }
      };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }, [video.youtube_video_id, togglePlay, toggleMute, toggleFullscreen, onToggleTheater, seekTo, onPlayNext]);

    const activeCaption = useMemo(() => {
      if (!captionsOn || !video.captions?.length) return null;
      return video.captions.find((c) => currentTime >= c.start && currentTime <= c.end)?.text || null;
    }, [captionsOn, video.captions, currentTime]);

    // Real YouTube IFrame Embed Mode when youtube_video_id is provided
    if (video.youtube_video_id) {
      const startParam = initialTime > 2 ? `&start=${Math.floor(initialTime)}` : '';
      return (
        <div
          ref={containerRef}
          className={`relative w-full aspect-video bg-black overflow-hidden ${
            theater ? 'rounded-none max-h-[80vh]' : 'md:rounded-xl'
          }`}
        >
          <iframe
            key={video.youtube_video_id}
            src={`https://www.youtube-nocookie.com/embed/${video.youtube_video_id}?rel=0&modestbranding=1&autoplay=0${startParam}`}
            title={video.title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
      );
    }

    const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
    const bufferedPct = duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0;

    return (
      <div
        ref={containerRef}
        className={`relative w-full aspect-video bg-black overflow-hidden select-none group ${
          theater || isFullscreen ? 'rounded-none max-h-[82vh]' : 'md:rounded-xl'
        }`}
        onMouseMove={scheduleHide}
        onMouseLeave={() => playing && !settingsOpen && setShowControls(false)}
      >
        <video
          key={videoKey}
          ref={videoRef}
          poster={video.thumbnail_url}
          playsInline
          preload="metadata"
          className="w-full h-full object-contain bg-black cursor-pointer"
          onClick={togglePlay}
          onDoubleClick={() => void toggleFullscreen()}
          onLoadedMetadata={(e) => {
            const el = e.currentTarget;
            if (el.duration && Number.isFinite(el.duration)) setDuration(el.duration);
            el.volume = volume;
            el.muted = muted;
            el.playbackRate = playbackRate;
            if (seekPending.current !== null) {
              el.currentTime = Math.min(el.duration || seekPending.current, seekPending.current);
              seekPending.current = null;
              if (resumePlayAfterSwitch.current) {
                resumePlayAfterSwitch.current = false;
                el.play().catch(() => {});
              }
            } else if (!restoredRef.current && initialTime >= 2 && initialTime < (el.duration || 0) - 1.5) {
              restoredRef.current = true;
              el.currentTime = initialTime;
              setCurrentTime(initialTime);
              setResumeBanner(`Resumed from ${formatDuration(initialTime)}`);
              window.setTimeout(() => setResumeBanner(null), 3500);
            }
          }}
          onPlay={() => {
            setPlaying(true);
            setEnded(false);
            setErrorText(null);
            if (!startedFired.current) {
              startedFired.current = true;
              onStarted?.();
            }
          }}
          onPause={() => setPlaying(false)}
          onWaiting={() => setBuffering(true)}
          onCanPlay={() => setBuffering(false)}
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            setCurrentTime(el.currentTime);
            if (el.buffered.length > 0) {
              setBufferedEnd(el.buffered.end(el.buffered.length - 1));
            }
            onProgress?.(el.currentTime, el.duration || duration);
          }}
          onEnded={() => {
            setPlaying(false);
            setEnded(true);
            setShowControls(true);
            onProgress?.(duration, duration);
          }}
          onError={() => {
            setBuffering(false);
            setErrorText('Unable to load this video stream. Try retrying or switching quality.');
          }}
        >
          {activeSources.map((s) => (
            <source key={`${s.src}-${s.type}`} src={s.src} type={s.type} />
          ))}
        </video>

        {/* Resume toast inside player */}
        {resumeBanner && (
          <div className="absolute top-4 left-4 px-3 py-1.5 rounded-full bg-black/80 text-white text-xs font-medium backdrop-blur-sm pointer-events-none">
            {resumeBanner}
          </div>
        )}

        {/* Active quality badge while switching */}
        {activeCaption && (
          <div className="absolute bottom-16 inset-x-4 flex justify-center pointer-events-none">
            <span className="px-3.5 py-1.5 rounded-lg bg-black/80 text-white text-sm sm:text-base font-medium text-center max-w-[85%] leading-snug">
              {activeCaption}
            </span>
          </div>
        )}

        {/* Big center play button before first play */}
        {!playing && !ended && !errorText && !buffering && (
          <button
            type="button"
            onClick={togglePlay}
            aria-label="Play video"
            className="absolute inset-0 m-auto w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full bg-black/75 hover:bg-black/90 text-white flex items-center justify-center transition-transform hover:scale-105 shadow-2xl border border-white/15"
          >
            <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-white ml-1" />
          </button>
        )}

        {/* Tap ripple pulse */}
        {centerPulse && (
          <div className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-black/60 text-white flex items-center justify-center pointer-events-none animate-ping">
            {centerPulse === 'play' ? <Play className="w-7 h-7 fill-white" /> : <Pause className="w-7 h-7 fill-white" />}
          </div>
        )}

        {/* Buffering spinner */}
        {buffering && !errorText && (
          <div className="absolute inset-0 m-auto w-12 h-12 flex items-center justify-center pointer-events-none">
            <Loader2 className="w-10 h-10 text-white animate-spin drop-shadow" />
          </div>
        )}

        {/* Error state */}
        {errorText && (
          <div className="absolute inset-0 bg-black/90 text-white flex flex-col items-center justify-center p-6 text-center gap-3 z-20">
            <AlertCircle className="w-10 h-10 text-white/80" />
            <p className="text-sm max-w-sm text-white/90">{errorText}</p>
            <button
              type="button"
              onClick={() => {
                setErrorText(null);
                setVideoKey((k) => k + 1);
              }}
              className="px-4 py-2 rounded-full bg-white text-[#0F0F0F] text-sm font-semibold hover:bg-white/90"
            >
              Retry playback
            </button>
          </div>
        )}

        {/* Up Next end screen */}
        {ended && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm text-white flex flex-col items-center justify-center p-6 z-20">
            {nextVideo ? (
              <div className="max-w-md w-full flex flex-col items-center text-center gap-3">
                <p className="text-xs uppercase tracking-widest text-white/70 font-semibold">
                  {autoplay ? `Up next in ${countdown}s` : 'Up next'}
                </p>
                <div className="w-48 aspect-video rounded-lg overflow-hidden border border-white/20 shadow-lg">
                  <img src={nextVideo.thumbnail_url} alt="" className="w-full h-full object-cover" />
                </div>
                <p className="font-bold text-base line-clamp-2">{nextVideo.title}</p>
                <p className="text-xs text-white/70">{nextVideo.channel?.name}</p>
                <div className="flex items-center gap-3 mt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEnded(false);
                      seekTo(0);
                      videoRef.current?.play().catch(() => {});
                    }}
                    className="px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 text-sm font-semibold inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-4 h-4" /> Replay
                  </button>
                  <button
                    type="button"
                    onClick={() => onPlayNext?.()}
                    className="px-5 py-2 rounded-full bg-white text-[#0F0F0F] hover:bg-white/90 text-sm font-semibold inline-flex items-center gap-1.5"
                  >
                    <Play className="w-4 h-4 fill-current" /> Play next
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setAutoplay((a) => !a)}
                  className="text-xs text-white/70 hover:text-white underline-offset-2 hover:underline mt-1"
                >
                  {autoplay ? 'Cancel autoplay' : 'Enable autoplay'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setEnded(false);
                  seekTo(0);
                  videoRef.current?.play().catch(() => {});
                }}
                className="px-5 py-2.5 rounded-full bg-white text-[#0F0F0F] font-semibold inline-flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" /> Watch again
              </button>
            )}
          </div>
        )}

        {/* Controls overlay */}
        <div
          className={`absolute inset-x-0 bottom-0 pt-14 pb-2 px-3 bg-gradient-to-t from-black/90 via-black/45 to-transparent transition-opacity duration-200 z-10 ${
            showControls || !playing || settingsOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          {/* Progress / Scrub bar */}
          <div
            className="relative h-5 flex items-center cursor-pointer group/scrub"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              seekTo(ratio * duration);
            }}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              setHoverTime(ratio * duration);
              setHoverX(ratio * rect.width);
            }}
            onMouseLeave={() => setHoverTime(null)}
          >
            {hoverTime !== null && (
              <div
                className="absolute -top-8 -translate-x-1/2 px-2 py-0.5 rounded bg-black/90 text-white text-[11px] font-semibold tabular-nums pointer-events-none"
                style={{ left: `${Math.max(24, hoverX)}px` }}
              >
                {formatDuration(hoverTime)}
              </div>
            )}
            <div className="relative w-full h-1 group-hover/scrub:h-1.5 transition-[height] rounded-full bg-white/30 overflow-hidden">
              <div className="absolute inset-y-0 left-0 bg-white/45" style={{ width: `${bufferedPct}%` }} />
              <div className="absolute inset-y-0 left-0 bg-white" style={{ width: `${progressPct}%` }} />
              {/* Chapter marker ticks */}
              {duration > 0 &&
                video.chapters?.map((ch) =>
                  ch.time > 0 && ch.time < duration ? (
                    <span
                      key={ch.time}
                      className="absolute inset-y-0 w-0.5 bg-black/70"
                      style={{ left: `${(ch.time / duration) * 100}%` }}
                    />
                  ) : null
                )}
            </div>
            <span
              className="absolute w-3.5 h-3.5 rounded-full bg-white shadow -translate-x-1/2 scale-0 group-hover/scrub:scale-100 transition-transform"
              style={{ left: `${progressPct}%` }}
            />
          </div>

          {/* Bottom control row */}
          <div className="flex items-center justify-between gap-1 text-white mt-0.5">
            <div className="flex items-center gap-0.5 sm:gap-1 min-w-0">
              <button
                type="button"
                onClick={togglePlay}
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15"
                aria-label={playing ? 'Pause' : 'Play'}
              >
                {playing ? <Pause className="w-5 h-5 fill-white" /> : <Play className="w-5 h-5 fill-white ml-0.5" />}
              </button>

              {nextVideo && onPlayNext && (
                <button
                  type="button"
                  onClick={onPlayNext}
                  className="hidden sm:flex w-9 h-9 rounded-full items-center justify-center hover:bg-white/15"
                  aria-label="Next video"
                  title="Next video (Shift+N)"
                >
                  <SkipForward className="w-[18px] h-[18px] fill-white" />
                </button>
              )}

              <div className="flex items-center group/vol">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15"
                  aria-label={muted || volume === 0 ? 'Unmute' : 'Mute'}
                >
                  {muted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                </button>
                <div className="hidden sm:flex items-center w-0 overflow-hidden group-hover/vol:w-20 focus-within:w-20 transition-[width] duration-200">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={muted ? 0 : volume}
                    onChange={(e) => changeVolume(parseFloat(e.target.value))}
                    aria-label="Volume"
                    className="player-range w-16 mx-1"
                  />
                </div>
              </div>

              <span className="text-[12px] sm:text-[13px] font-medium tabular-nums ml-1 whitespace-nowrap">
                {formatDuration(currentTime)} <span className="text-white/60">/ {formatDuration(duration)}</span>
              </span>
            </div>

            <div className="flex items-center gap-0.5 sm:gap-1 relative">
              {video.captions?.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCaptionsOn((v) => !v)}
                  className={`w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15 ${
                    captionsOn ? 'underline decoration-2 underline-offset-4' : ''
                  }`}
                  aria-label="Toggle captions"
                  title="Captions (C)"
                >
                  <Captions className={`w-5 h-5 ${captionsOn ? 'text-white' : 'text-white/80'}`} />
                </button>
              )}

              {/* Settings (Speed & Quality) */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setSettingsOpen((o) => !o);
                    setSettingsTab('main');
                  }}
                  className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15"
                  aria-label="Playback settings"
                  title="Playback speed & quality"
                >
                  <Settings className={`w-[19px] h-[19px] transition-transform ${settingsOpen ? 'rotate-45' : ''}`} />
                </button>

                {settingsOpen && (
                  <div className="absolute bottom-11 right-0 w-56 rounded-xl bg-[#0F0F0F]/95 border border-white/15 backdrop-blur-md shadow-2xl overflow-hidden text-[13px] text-white z-30">
                    {settingsTab === 'main' && (
                      <div className="py-1.5">
                        <button
                          type="button"
                          onClick={() => setSettingsTab('speed')}
                          className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-white/10"
                        >
                          <span>Playback speed</span>
                          <span className="text-white/70 font-medium">{playbackRate === 1 ? 'Normal' : `${playbackRate}×`}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSettingsTab('quality')}
                          className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-white/10"
                        >
                          <span>Quality</span>
                          <span className="text-white/70 font-medium">
                            {quality === 'auto' ? 'Auto (540p HD)' : quality === 'hd' ? '540p HD' : '360p SD'}
                          </span>
                        </button>
                      </div>
                    )}

                    {settingsTab === 'speed' && (
                      <div className="py-1.5">
                        <button
                          type="button"
                          onClick={() => setSettingsTab('main')}
                          className="w-full px-4 py-2 text-left font-semibold border-b border-white/10 hover:bg-white/10"
                        >
                          ← Playback speed
                        </button>
                        {SPEEDS.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => changeSpeed(s)}
                            className="w-full px-4 py-2 flex items-center justify-between hover:bg-white/10"
                          >
                            <span>{s === 1 ? 'Normal' : `${s}×`}</span>
                            {playbackRate === s && <Check className="w-4 h-4" />}
                          </button>
                        ))}
                      </div>
                    )}

                    {settingsTab === 'quality' && (
                      <div className="py-1.5">
                        <button
                          type="button"
                          onClick={() => setSettingsTab('main')}
                          className="w-full px-4 py-2 text-left font-semibold border-b border-white/10 hover:bg-white/10"
                        >
                          ← Quality
                        </button>
                        {[
                          { id: 'auto' as const, label: 'Auto (Recommended)' },
                          { id: 'hd' as const, label: '540p HD' },
                          ...(hasSd ? [{ id: 'sd' as const, label: '360p SD (Data Saver)' }] : []),
                        ].map((q) => (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => changeQuality(q.id)}
                            className="w-full px-4 py-2 flex items-center justify-between hover:bg-white/10"
                          >
                            <span>{q.label}</span>
                            {quality === q.id && <Check className="w-4 h-4" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => void togglePiP()}
                className="hidden sm:flex w-9 h-9 rounded-full items-center justify-center hover:bg-white/15"
                aria-label="Picture in Picture"
                title="Picture in Picture"
              >
                <PictureInPicture2 className="w-[18px] h-[18px]" />
              </button>

              <button
                type="button"
                onClick={onToggleTheater}
                className="hidden lg:flex w-9 h-9 rounded-full items-center justify-center hover:bg-white/15"
                aria-label="Theater mode"
                title="Theater mode (T)"
              >
                <RectangleHorizontal className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15"
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                title="Fullscreen (F)"
              >
                {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

VideoPlayer.displayName = 'VideoPlayer';
