/** Все ключи приложения в localStorage начинаются с этого префикса. */
export const STORAGE_PREFIX = 'lera-piano:';

/**
 * Читает состояние, сохранённое прежней версией приложения (до 1.7.0), чтобы настройки
 * учителя не потерялись при обновлении. Формат записи zustand persist: { state, version }.
 */
export function readLegacyState<T>(name: string): Partial<T> {
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + name);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as { state?: Partial<T> };
    return parsed.state && typeof parsed.state === 'object' ? parsed.state : {};
  } catch {
    return {};
  }
}

/** Удаляет все сохранённые данные приложения. */
export function clearAppStorage(): void {
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith(STORAGE_PREFIX)) window.localStorage.removeItem(key);
    }
  } catch {
    // хранилище недоступно — нечего удалять
  }
}
