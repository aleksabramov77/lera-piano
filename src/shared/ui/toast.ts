import { create } from 'zustand';

/** Короткое сообщение вверху экрана, исчезает само. */
export const useToast = create<{ text: string | null }>(() => ({ text: null }));

let timer = 0;
export function showToast(text: string): void {
  useToast.setState({ text });
  window.clearTimeout(timer);
  timer = window.setTimeout(() => useToast.setState({ text: null }), 2600);
}
