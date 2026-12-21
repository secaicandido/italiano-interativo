import { useEffect, useState } from "react";
import { todayKey } from "./format.js";

const KEY = "italiano-interativo-v1";

const empty = () => ({ progress: {}, favorites: [], days: {}, lastLesson: null });

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    return { ...empty(), ...(raw || {}) };
  } catch {
    return empty();
  }
}

let state = load();
const listeners = new Set();

function commit(next) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: keep in memory */
  }
  listeners.forEach((fn) => fn(state));
}

export function useStore() {
  const [snap, setSnap] = useState(state);
  useEffect(() => {
    listeners.add(setSnap);
    return () => listeners.delete(setSnap);
  }, []);
  return snap;
}

export const actions = {
  savePosition(lessonId, position, duration) {
    const prev = state.progress[lessonId] || {};
    commit({
      ...state,
      lastLesson: lessonId,
      progress: {
        ...state.progress,
        [lessonId]: {
          ...prev,
          position: Math.round(position),
          duration: Math.round(duration || prev.duration || 0),
          watchedAt: Date.now(),
        },
      },
    });
  },
  complete(lessonId, done = true) {
    const prev = state.progress[lessonId] || {};
    commit({
      ...state,
      progress: {
        ...state.progress,
        [lessonId]: { ...prev, completed: done, completedAt: done ? Date.now() : null },
      },
    });
  },
  toggleFavorite(lessonId) {
    const has = state.favorites.includes(lessonId);
    commit({
      ...state,
      favorites: has
        ? state.favorites.filter((id) => id !== lessonId)
        : [...state.favorites, lessonId],
    });
  },
  addMinutes(min) {
    if (!min) return;
    const key = todayKey();
    commit({
      ...state,
      days: { ...state.days, [key]: (state.days[key] || 0) + min },
    });
  },
  visitLesson(lessonId) {
    commit({ ...state, lastLesson: lessonId });
  },
};
