// Dates in words. Getting the names of days and months ready is slow, so we do it once for each style.
const styles = new Map<string, Intl.DateTimeFormat>();

export function dateText(at: number | Date, style: Intl.DateTimeFormatOptions) {
  const key = Object.entries(style).join();
  let made = styles.get(key);
  if (!made) styles.set(key, (made = new Intl.DateTimeFormat('en-ZA', style)));
  return made.format(at);
}
