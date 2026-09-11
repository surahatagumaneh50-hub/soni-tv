import React, { createContext, useContext, useState, useCallback, useRef } from "react";

export interface MiniPlayerVideo {
  id: string;
  title: string;
  thumbnail_url?: string | null;
  video_url?: string | null;
  duration?: string | null;
  isYouTube: boolean;
  youtubeId?: string | null;
}

interface MiniPlayerContextType {
  currentVideo: MiniPlayerVideo | null;
  isMinimized: boolean;
  isPlaying: boolean;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  playVideo: (video: MiniPlayerVideo) => void;
  minimize: () => void;
  expand: () => void;
  close: () => void;
  togglePlay: () => void;
  setIsPlaying: (playing: boolean) => void;
}

const MiniPlayerContext = createContext<MiniPlayerContextType | null>(null);

export function MiniPlayerProvider({ children }: { children: React.ReactNode }) {
  const [currentVideo, setCurrentVideo] = useState<MiniPlayerVideo | null>(null);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const playVideo = useCallback((video: MiniPlayerVideo) => {
    setCurrentVideo(video);
    setIsMinimized(false);
    setIsPlaying(true);
  }, []);

  const minimize = useCallback(() => {
    setIsMinimized(true);
  }, []);

  const expand = useCallback(() => {
    setIsMinimized(false);
  }, []);

  const close = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.src = "";
    }
    setCurrentVideo(null);
    setIsMinimized(false);
    setIsPlaying(false);
  }, []);

  const togglePlay = useCallback(() => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    }
    // For YouTube, we just toggle state (iframe can't be controlled easily)
    setIsPlaying((p) => !p);
  }, []);

  return (
    <MiniPlayerContext.Provider
      value={{
        currentVideo,
        isMinimized,
        isPlaying,
        videoRef,
        playVideo,
        minimize,
        expand,
        close,
        togglePlay,
        setIsPlaying,
      }}
    >
      {children}
    </MiniPlayerContext.Provider>
  );
}

export function useMiniPlayer() {
  const ctx = useContext(MiniPlayerContext);
  if (!ctx) throw new Error("useMiniPlayer must be used within MiniPlayerProvider");
  return ctx;
}
