"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { siteConfig } from "@/data/siteConfig";

const YT_PLAYING = 1;
const YT_PAUSED = 2;
const YT_BUFFERING = 3;
const SEEK_STEP = 10; // seconds for the -10s / +10s buttons

type YTPlayer = {
  playVideo: () => void;
  pauseVideo: () => void;
  mute: () => void;
  unMute: () => void;
  destroy: () => void;
  getPlayerState: () => number;
  getCurrentTime: () => number;
  getDuration: () => number;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
};

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement,
        options: {
          videoId: string;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: (event: { target: YTPlayer }) => void;
            onStateChange?: (event: { target: YTPlayer; data: number }) => void;
          };
        },
      ) => YTPlayer;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

function formatTime(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return "0:00";
  const m = Math.floor(totalSeconds / 60);
  const s = Math.floor(totalSeconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

interface VideoShowcaseProps {
  isActive?: boolean;
}

export default function VideoShowcase({ isActive }: VideoShowcaseProps) {
  const t = useTranslations("video");
  const videoContainerRef = useRef<HTMLDivElement>(null);
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const playerReadyRef = useRef(false);
  const isInViewRef = useRef(false);
  const isMutedRef = useRef(true);
  const userPausedRef = useRef(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  // Double-tap seek feedback (2026-12-17, user, YouTube-style):
  // double-tap the left half = -10s, right half = +10s, with the
  // ripple + chevrons + "10 secondes" animation on that side.
  const [seekFeedback, setSeekFeedback] = useState<{
    side: "left" | "right";
    total: number;
    key: number;
  } | null>(null);
  const lastTapRef = useRef<{ time: number; side: "left" | "right" } | null>(null);
  const pendingToggleRef = useRef<number | null>(null);
  const seekFeedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  const applyPlayback = useCallback((shouldPlay: boolean) => {
    const player = playerRef.current;
    if (!player || !playerReadyRef.current) return;

    if (shouldPlay) {
      // Respect a manual pause: don't auto-resume a video the user paused.
      if (userPausedRef.current) return;
      if (isMutedRef.current) {
        player.mute();
      } else {
        player.unMute();
      }
      player.playVideo();
      return;
    }

    const state = player.getPlayerState();
    if (state === YT_PLAYING || state === YT_BUFFERING) {
      player.pauseVideo();
    }
  }, []);

  useEffect(() => {
    const initPlayer = () => {
      if (!playerContainerRef.current || playerRef.current) return;

      new window.YT!.Player(playerContainerRef.current, {
        videoId: siteConfig.assets.youtubeVideoId,
        playerVars: {
          controls: 0,
          disablekb: 1,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          enablejsapi: 1,
          origin: typeof window !== "undefined" ? window.location.origin : "",
        },
        events: {
          onReady: (event) => {
            playerRef.current = event.target;
            playerReadyRef.current = true;
            const iframe = playerContainerRef.current?.querySelector("iframe");
            if (iframe) {
              iframe.style.pointerEvents = "none";
              iframe.style.width = "100%";
              iframe.style.height = "100%";
            }
            event.target.mute();
            setDuration(event.target.getDuration() || 0);
            applyPlayback(isInViewRef.current);
          },
          onStateChange: (event) => {
            const state = event.data;
            setIsPlaying(state === YT_PLAYING || state === YT_BUFFERING);
            if (state === YT_PLAYING) {
              setDuration(event.target.getDuration() || 0);
            }
          },
        },
      });
    };

    if (typeof isActive === "boolean") {
      isInViewRef.current = isActive;
    }

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const existingScript = document.querySelector('script[src*="youtube.com/iframe_api"]');
      if (!existingScript) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        document.head.appendChild(tag);
      }

      const previousReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previousReady?.();
        initPlayer();
      };
    }

    return () => {
      playerReadyRef.current = false;
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, [applyPlayback, isActive]);

  // Respond immediately when isActive prop changes
  useEffect(() => {
    if (typeof isActive === "boolean") {
      isInViewRef.current = isActive;
      applyPlayback(isActive);
    }
  }, [isActive, applyPlayback]);

  // Fallback observer if isActive prop is not provided (standalone mode)
  useEffect(() => {
    if (typeof isActive === "boolean") return;

    const container = videoContainerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;

        isInViewRef.current = entry.isIntersecting;
        applyPlayback(entry.isIntersecting);
      },
      { threshold: 0 },
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, [isActive, applyPlayback]);

  // Poll the playhead while the video is playing so the progress bar
  // and the time display stay in sync with the video.
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      const player = playerRef.current;
      if (!player || !playerReadyRef.current) return;
      setCurrentTime(player.getCurrentTime() || 0);
      const d = player.getDuration() || 0;
      if (d > 0) setDuration(d);
    }, 500);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const togglePlay = () => {
    const player = playerRef.current;
    if (!player || !playerReadyRef.current) return;

    if (isPlaying) {
      userPausedRef.current = true;
      player.pauseVideo();
      setIsPlaying(false);
    } else {
      userPausedRef.current = false;
      if (isMutedRef.current) {
        player.mute();
      } else {
        player.unMute();
      }
      player.playVideo();
      setIsPlaying(true);
    }
  };

  const seekBy = (seconds: number) => {
    const player = playerRef.current;
    if (!player || !playerReadyRef.current) return;
    const target = Math.min(
      Math.max(0, (player.getCurrentTime() || 0) + seconds),
      duration || 0,
    );
    player.seekTo(target, true);
    setCurrentTime(target);
  };

  const showSeekFeedback = (side: "left" | "right") => {
    setSeekFeedback((prev) => ({
      side,
      total:
        prev && prev.side === side ? prev.total + SEEK_STEP : SEEK_STEP,
      key: Date.now(),
    }));
    if (seekFeedbackTimerRef.current) {
      window.clearTimeout(seekFeedbackTimerRef.current);
    }
    seekFeedbackTimerRef.current = window.setTimeout(
      () => setSeekFeedback(null),
      680,
    );
  };

  // Tap handling on the video frame: a single tap toggles play/pause
  // (delayed briefly so a double tap can win), a double tap on the
  // left/right half seeks -10s / +10s with the YouTube-style
  // animation. Repeated double taps keep adding 10s.
  const handleFrameTap = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = videoContainerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const side = e.clientX - rect.left < rect.width / 2 ? "left" : "right";
    const now = Date.now();
    const last = lastTapRef.current;
    if (last && last.side === side && now - last.time < 320) {
      lastTapRef.current = null;
      if (pendingToggleRef.current) {
        window.clearTimeout(pendingToggleRef.current);
        pendingToggleRef.current = null;
      }
      seekBy(side === "left" ? -SEEK_STEP : SEEK_STEP);
      showSeekFeedback(side);
      // A third tap right after counts as the start of another
      // double tap on the same side.
      lastTapRef.current = { time: now, side };
      return;
    }
    lastTapRef.current = { time: now, side };
    if (pendingToggleRef.current) {
      window.clearTimeout(pendingToggleRef.current);
    }
    pendingToggleRef.current = window.setTimeout(() => {
      pendingToggleRef.current = null;
      lastTapRef.current = null;
      togglePlay();
    }, 320);
  };

  const seekToFraction = (fraction: number) => {
    const player = playerRef.current;
    if (!player || !playerReadyRef.current || !duration) return;
    const target = Math.min(Math.max(0, fraction), 1) * duration;
    player.seekTo(target, true);
    setCurrentTime(target);
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const bar = progressBarRef.current;
    if (!bar || !duration) return;
    const rect = bar.getBoundingClientRect();
    const fraction = (e.clientX - rect.left) / rect.width;
    seekToFraction(fraction);
  };

  const toggleMute = () => {
    const player = playerRef.current;
    if (!player || !playerReadyRef.current) return;

    if (isMuted) {
      player.unMute();
      setIsMuted(false);
    } else {
      player.mute();
      setIsMuted(true);
    }
  };

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div ref={videoContainerRef} className="relative h-full min-h-[100dvh] w-full overflow-hidden bg-black">
      {/* Full-bleed cover video (2026-11-29): the 16:9 YouTube player is
          sized to always cover the whole panel — width 100vw / height
          56.25vw, with min-height 100dvh and min-width 177.78dvh so it
          covers tall screens too — centred, the excess cropped.
          Clicking / tapping the frame toggles play/pause (2026-12-05):
          the iframe itself ignores pointer events, so the click lands
          on this div. The control bar below is a sibling, so its
          buttons and progress bar are not affected. */}
      <div
        onClick={handleFrameTap}
        className="absolute left-1/2 top-1/2 h-[56.25vw] w-[100vw] min-h-[100dvh] min-w-[177.78dvh] -translate-x-1/2 -translate-y-1/2 cursor-pointer"
      >
        <div ref={playerContainerRef} className="pointer-events-none absolute inset-0 h-full w-full" />
      </div>

      {/* Double-tap seek animation (2026-12-17): half-screen ripple
          on the tapped side, chevrons pointing the seek direction,
          and the accumulated seconds, like YouTube. */}
      {seekFeedback && (
        <div
          key={seekFeedback.key}
          aria-hidden
          className={`seek-feedback pointer-events-none absolute inset-y-0 z-[5] flex w-1/2 flex-col items-center justify-center gap-2 text-white ${
            seekFeedback.side === "left"
              ? "left-0 rounded-r-[50%] bg-white/15"
              : "right-0 rounded-l-[50%] bg-white/15"
          }`}
        >
          <span className="flex items-center">
            {[0, 1, 2].map((i) => (
              <svg
                key={i}
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className={`seek-chevron -mx-1.5 h-9 w-9 ${
                  seekFeedback.side === "left" ? "rotate-180" : ""
                }`}
                style={{
                  animationDelay: `${
                    (seekFeedback.side === "left" ? 2 - i : i) * 0.12
                  }s`,
                }}
              >
                <path d="M8.59 16.59 13.17 12 8.59 7.41 10 6l6 6-6 6z" />
              </svg>
            ))}
          </span>
          <span className="font-sans text-sm font-semibold drop-shadow">
            {seekFeedback.side === "left" ? "-" : "+"}
            {seekFeedback.total} secondes
          </span>
        </div>
      )}

      {/* Player controls (2026-11-29): play/pause, -10s / +10s, a
          clickable progress bar with the time, and mute — in a slim
          bar at the bottom of the video. The YouTube iframe itself has
          no controls and ignores pointer events; clicking / tapping the
          video frame above also toggles play/pause (2026-12-05). */}
      <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/80 via-black/50 to-transparent px-4 pb-4 pt-10 sm:px-6">
        <div
          ref={progressBarRef}
          onClick={handleProgressClick}
          role="slider"
          aria-label="Progression de la vidéo"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(currentTime)}
          className="group relative h-1.5 w-full cursor-pointer rounded-full bg-white/30"
        >
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-brand-orange"
            style={{ width: `${progress}%` }}
          />
          <div
            className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow"
            style={{ left: `${progress}%` }}
          />
        </div>

        <div className="mt-3 flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={togglePlay}
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-sm transition hover:bg-white/30 active:bg-brand-orange active:text-white"
            aria-label={isPlaying ? t("pause") : t("play")}
          >
            {isPlaying ? (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5" aria-hidden="true">
                <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </button>

          <button
            type="button"
            onClick={() => seekBy(-SEEK_STEP)}
            className="flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-full bg-white/15 px-3 text-xs font-semibold text-white ring-1 ring-white/25 backdrop-blur-sm transition hover:bg-white/30 active:bg-brand-orange active:text-white"
            aria-label="Reculer de 10 secondes"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden="true">
              <path d="M12.5 3a9 9 0 1 0 9 9 9 9 0 0 0-9-9zm4.4 8.6a.6.6 0 0 1-.6.6h-4.7l1.6 1.6a.6.6 0 0 1-.9.9l-2.7-2.7a.6.6 0 0 1 0-.9l2.7-2.7a.6.6 0 0 1 .9.9l-1.6 1.6h4.7a.6.6 0 0 1 .6.6z" />
            </svg>
            10
          </button>

          <button
            type="button"
            onClick={() => seekBy(SEEK_STEP)}
            className="flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-full bg-white/15 px-3 text-xs font-semibold text-white ring-1 ring-white/25 backdrop-blur-sm transition hover:bg-white/30 active:bg-brand-orange active:text-white"
            aria-label="Avancer de 10 secondes"
          >
            10
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden="true">
              <path d="M11.5 3a9 9 0 1 1-9 9 9 9 0 0 1 9-9zm-4.4 8.6a.6.6 0 0 0 .6.6h4.7l-1.6 1.6a.6.6 0 0 0 .9.9l2.7-2.7a.6.6 0 0 0 0-.9l-2.7-2.7a.6.6 0 0 0-.9.9l1.6 1.6H7.7a.6.6 0 0 0-.6.6z" />
            </svg>
          </button>

          <span className="ml-1 shrink-0 font-sans text-xs tabular-nums text-white/90 sm:text-sm">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>

          <div className="flex-1" />

          <button
            type="button"
            onClick={toggleMute}
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-sm transition hover:bg-white/30 active:bg-brand-orange active:text-white"
            aria-label={isMuted ? t("unmute") : t("mute")}
          >
            {isMuted ? (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5" aria-hidden="true">
                <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5" aria-hidden="true">
                <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
