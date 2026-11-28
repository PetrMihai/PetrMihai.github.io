/**
 * The made-up friend in the Zilele prietenilor miniature turns 30 on the next 14 March.
 * Rendered at build time and recomputed in the visitor's browser.
 */
export function birthdayLine(now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let birthday = new Date(today.getFullYear(), 2, 14);
  if (birthday < today) birthday = new Date(today.getFullYear() + 1, 2, 14);
  const days = Math.round((birthday.getTime() - today.getTime()) / 86_400_000);
  const weekday = birthday.toLocaleDateString('en-GB', { weekday: 'long' });
  if (days === 0) return `Andrei turns 30 today, ${weekday} 14 March`;
  if (days === 1) return `Andrei turns 30 tomorrow, ${weekday} 14 March`;
  return `Andrei turns 30 on ${weekday} 14 March, in ${days} days`;
}
