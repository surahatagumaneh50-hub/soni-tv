import { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { useNavigate } from "react-router-dom";

export interface QueueItem {
  id: string; // YouTube video id
  title: string;
  thumbnail?: string;
}

interface PlayQueueContextValue {
  items: QueueItem[];
  currentIndex: number;
  sourceTitle: string | null;
  current: QueueItem | null;
  next: QueueItem | null;
  hasQueue: boolean;
  startQueue: (items: QueueItem[], startIndex: number, sourceTitle: string) => void;
  playAt: (index: number) => void;
  playNext: () => void;
  playPrev: () => void;
  syncToVideoId: (youtubeId: string) => void;
  clearQueue: () => void;
}

const PlayQueueContext = createContext<PlayQueueContextValue | undefined>(undefined);

const STORAGE_KEY = "soni-play-queue";

interface StoredQueue {
  items: QueueItem[];
  currentIndex: number;
  sourceTitle: string | null;
}

const loadQueue = (): StoredQueue => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.items)) {
        return {
          items: parsed.items,
          currentIndex: typeof parsed.currentIndex === "number" ? parsed.currentIndex : 0,
          sourceTitle: parsed.sourceTitle ?? null,
        };
      }
    }
  } catch {
    /* ignore */
  }
  return { items: [], currentIndex: 0, sourceTitle: null };
};

export const buildWatchPath = (item: QueueItem) => {
  const params = new URLSearchParams({ title: item.title, thumb: item.thumbnail || "" });
  return `/watch/yt-${item.id}?${params.toString()}`;
};

export function PlayQueueProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [state, setState] = useState<StoredQueue>(loadQueue);

  const persist = useCallback((next: StoredQueue) => {
    setState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }, []);

  const startQueue = useCallback(
    (items: QueueItem[], startIndex: number, sourceTitle: string) => {
      const index = Math.max(0, Math.min(startIndex, items.length - 1));
      persist({ items, currentIndex: index, sourceTitle });
      if (items[index]) navigate(buildWatchPath(items[index]));
    },
    [navigate, persist],
  );

  const playAt = useCallback(
    (index: number) => {
      setState((prev) => {
        if (index < 0 || index >= prev.items.length) return prev;
        const next = { ...prev, currentIndex: index };
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          /* ignore */
        }
        navigate(buildWatchPath(prev.items[index]));
        return next;
      });
    },
    [navigate],
  );

  const playNext = useCallback(() => {
    setState((prev) => {
      const i = prev.currentIndex + 1;
      if (i >= prev.items.length) return prev;
      const next = { ...prev, currentIndex: i };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      navigate(buildWatchPath(prev.items[i]));
      return next;
    });
  }, [navigate]);

  const playPrev = useCallback(() => {
    setState((prev) => {
      const i = prev.currentIndex - 1;
      if (i < 0) return prev;
      const next = { ...prev, currentIndex: i };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      navigate(buildWatchPath(prev.items[i]));
      return next;
    });
  }, [navigate]);

  // Keep the queue pointer in sync when the user lands on a video directly
  const syncToVideoId = useCallback((youtubeId: string) => {
    setState((prev) => {
      const i = prev.items.findIndex((it) => it.id === youtubeId);
      if (i === -1 || i === prev.currentIndex) return prev;
      const next = { ...prev, currentIndex: i };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const clearQueue = useCallback(() => {
    persist({ items: [], currentIndex: 0, sourceTitle: null });
  }, [persist]);

  const value: PlayQueueContextValue = {
    items: state.items,
    currentIndex: state.currentIndex,
    sourceTitle: state.sourceTitle,
    current: state.items[state.currentIndex] || null,
    next: state.items[state.currentIndex + 1] || null,
    hasQueue: state.items.length > 0,
    startQueue,
    playAt,
    playNext,
    playPrev,
    syncToVideoId,
    clearQueue,
  };

  return <PlayQueueContext.Provider value={value}>{children}</PlayQueueContext.Provider>;
}

export function usePlayQueue() {
  const ctx = useContext(PlayQueueContext);
  if (!ctx) throw new Error("usePlayQueue must be used within PlayQueueProvider");
  return ctx;
}
