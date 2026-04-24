export function isYouVersionEnabled(): boolean {
  return Boolean(import.meta.env.VITE_YV_APP_KEY);
}