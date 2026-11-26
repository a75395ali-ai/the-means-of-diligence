import { useSyncExternalStore } from "react";
import { SAMPLE_TASKS, type Task } from "./sample-data";

function createStore<T>(initial: T) {
  let state = initial;
  const subs = new Set<() => void>();
  return {
    get: () => state,
    set: (fn: (s: T) => T) => { state = fn(state); subs.forEach((l) => l()); },
    subscribe: (l: () => void) => { subs.add(l); return () => subs.delete(l); },
  };
}

const tasks = createStore<Task[]>(SAMPLE_TASKS);
export function useTasks() {
  const list = useSyncExternalStore(tasks.subscribe, tasks.get, tasks.get);
  return {
    tasks: list,
    toggle: (id: string) => tasks.set((s) => s.map((t) => (t.id === id ? { ...t, done: !t.done } : t))),
    add: (t: Omit<Task, "id" | "done">) => tasks.set((s) => [...s, { ...t, id: crypto.randomUUID(), done: false }]),
    remove: (id: string) => tasks.set((s) => s.filter((t) => t.id !== id)),
  };
}

// محاكاة واجهة التنزيل للعمل دون اتصال (نموذج أولي، لا توجد ملفات حقيقية بعد)
export type Download = { id: string; title: string; size: number; progress: number };
const downloads = createStore<Download[]>([
  { id: "sample-math-12", title: "ملف تجريبي — الرياضيات", size: 12, progress: 100 },
]);
export function useDownloads() {
  const list = useSyncExternalStore(downloads.subscribe, downloads.get, downloads.get);
  return {
    downloads: list,
    status: (id: string) => list.find((d) => d.id === id),
    start: (id: string, title: string) => {
      if (downloads.get().some((d) => d.id === id)) return;
      downloads.set((s) => [...s, { id, title, size: 8 + Math.round(Math.random() * 20), progress: 0 }]);
      const timer = setInterval(() => {
        downloads.set((s) => s.map((d) => (d.id === id ? { ...d, progress: Math.min(100, d.progress + 12) } : d)));
        if ((downloads.get().find((d) => d.id === id)?.progress ?? 100) >= 100) clearInterval(timer);
      }, 350);
    },
    remove: (id: string) => downloads.set((s) => s.filter((d) => d.id !== id)),
  };
}
