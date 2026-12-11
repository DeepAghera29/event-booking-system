import { Link } from 'react-router-dom';
import { Event } from '../../types';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import { formatDateTime, formatCurrency, getCategoryColor, isEventPast } from '../../utils/formatters';

interface EventCardProps {
  event: Event;
}

export default function EventCard({ event }: EventCardProps) {
  const isPast = isEventPast(event.dateTime);
  const isSoldOut = event.seatsAvailable === 0;

  return (
    <Link to={`/events/${event.id}`}>
      <Card className="p-6 h-full flex flex-col hover:scale-[1.02] transition-transform duration-200">
        <div className="flex justify-between items-start mb-4">
          <h3 className="text-xl font-semibold text-gray-900 line-clamp-2 flex-1">
            {event.name}
          </h3>
          <Badge className={getCategoryColor(event.category)}>
            {event.category}
          </Badge>
        </div>

        <div className="space-y-3 flex-grow">
          <div className="flex items-center text-gray-600">
            <span className="text-lg mr-2">📍</span>
            <span className="text-sm">{event.venue}</span>
          </div>

          <div className="flex items-center text-gray-600">
            <span className="text-lg mr-2">📅</span>
            <span className="text-sm">{formatDateTime(event.dateTime)}</span>
          </div>

          <div className="flex items-center text-gray-600">
            <span className="text-lg mr-2">💰</span>
            <span className="text-sm font-semibold text-gray-900">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>

          <div className="flex items-center text-gray-600">
            <span className="text-lg mr-2">🪑</span>
            <span className="text-sm">
              {event.seatsAvailable} seats available
            </span>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-gray-200 flex items-center justify-between">
          <span className="text-sm text-gray-500">
            Code: {event.eventCode}
          </span>
          
          {isPast ? (
            <Badge variant="danger">Event Ended</Badge>
          ) : isSoldOut ? (
            <Badge variant="warning">Sold Out</Badge>
          ) : (
            <span className="text-sm font-medium text-primary-600">
              Book Now →
            </span>
          )}
        </div>
      </Card>
    </Link>
  );
}
