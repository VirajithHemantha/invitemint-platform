// All dates are entered as Sri Lanka local time ("2027-01-05T09:00") and displayed exactly as entered.

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export interface WeddingDate {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number;
  minute: number;
  weekday: string;
  monthName: string;
}

export function parseWeddingDate(value: string): WeddingDate {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(value || '');
  const [year, month, day, hour, minute] = m
    ? [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4] ?? 9), Number(m[5] ?? 0)]
    : [2027, 1, 1, 9, 0];
  // Day of week computed in UTC so the visitor's timezone can't shift it
  const weekday = DAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return { year, month, day, hour, minute, weekday, monthName: MONTHS[month - 1] ?? '' };
}

const pad = (n: number) => String(n).padStart(2, '0');

export function formatTime(hour: number, minute: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${pad(h12)}:${pad(minute)} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** The moment of the wedding (Sri Lanka time, UTC+05:30) for the countdown */
export function weddingTimestamp(value: string): number {
  const d = parseWeddingDate(value);
  return Date.UTC(d.year, d.month - 1, d.day, d.hour, d.minute) - (5 * 60 + 30) * 60 * 1000;
}

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve',
  'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function underHundred(n: number): string {
  if (n < 20) return ONES[n];
  return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
}

/** 2027 -> "Two Thousand Twenty Seven" */
export function yearInWords(year: number): string {
  const thousands = Math.floor(year / 1000);
  const rest = year % 1000;
  const hundreds = Math.floor(rest / 100);
  const tail = rest % 100;
  return [
    thousands ? `${ONES[thousands]} Thousand` : '',
    hundreds ? `${ONES[hundreds]} Hundred` : '',
    tail ? underHundred(tail) : '',
  ].filter(Boolean).join(' ');
}

export const dateFormats = (value: string) => {
  const d = parseWeddingDate(value);
  const time = formatTime(d.hour, d.minute);
  return {
    raw: d,
    time,
    dots: `${pad(d.day)} . ${pad(d.month)} . ${d.year}`,                       // 05 . 01 . 2027
    weekdayMonthDay: `${d.weekday}, ${d.monthName} ${pad(d.day)}`,             // Tuesday, January 05
    yearWords: `The Year ${yearInWords(d.year)}`,                              // The Year Two Thousand Twenty Seven
    full: `${d.weekday} ${pad(d.day)} ${d.monthName} ${d.year} At ${time}`,    // Tuesday 05 January 2027 At 09:00 AM
    monthDayYear: `${d.monthName} ${pad(d.day)}, ${d.year}`,                   // January 05, 2027
    monthYear: `${d.monthName} ${d.year}`,                                     // January 2027
  };
};
