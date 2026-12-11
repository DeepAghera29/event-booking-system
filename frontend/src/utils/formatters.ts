import { format, parseISO, isPast, isFuture } from 'date-fns';

export function formatDate(date: string | Date): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, 'PPP'); // e.g., "December 11, 2026"
}

export function formatDateTime(date: string | Date): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, 'PPP p'); // e.g., "December 11, 2026 at 3:00 PM"
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function isEventPast(dateTime: string): boolean {
  return isPast(parseISO(dateTime));
}

export function isEventFuture(dateTime: string): boolean {
  return isFuture(parseISO(dateTime));
}

export function getCategoryColor(category: string): string {
  const colors: Record<string, string> = {
    CONCERT: 'bg-purple-100 text-purple-800',
    CONFERENCE: 'bg-blue-100 text-blue-800',
    SPORTS: 'bg-green-100 text-green-800',
    THEATRE: 'bg-pink-100 text-pink-800',
    OTHER: 'bg-gray-100 text-gray-800',
  };
  return colors[category] || colors.OTHER;
}

export function getStatusColor(status: string): string {
  return status === 'CONFIRMED'
    ? 'bg-green-100 text-green-800'
    : 'bg-red-100 text-red-800';
}
