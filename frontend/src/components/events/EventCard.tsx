import { Link } from 'react-router-dom';
import { Event } from '../../types';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import { formatDateTime, formatCurrency, getCategoryColor, isEventPast } from '../../utils/formatters';

interface EventCardProps {
  event: Event;
}

// HD placeholder images for different event categories  
const categoryImages: Record<string, string> = {
  CONCERT: 'https://images.unsplash.com/photo-1540039155733-5f86c3ef7f29?w=800&h=500&fit=crop',
  CONFERENCE: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&h=500&fit=crop',
  SPORTS: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800&h=500&fit=crop',
  THEATRE: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=800&h=500&fit=crop',
  OTHER: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&h=500&fit=crop',
};

export default function EventCard({ event }: EventCardProps) {
  const isPast = isEventPast(event.dateTime);
  const isSoldOut = event.seatsAvailable === 0;
  const image = event.imageUrl || categoryImages[event.category];

  return (
    <Link to={`/events/${event.id}`}>
      <Card className="overflow-hidden h-full hover:shadow-2xl transition-all duration-300 group">
        {/* Image Section */}
        <div className="relative h-48 overflow-hidden bg-gradient-to-br from-blue-400 to-purple-500">
          <img
            src={image}
            alt={event.name}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            onError={(e) => {
              e.currentTarget.src = categoryImages[event.category];
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
          
          {/* Category Badge */}
          <div className="absolute top-3 right-3 z-10">
            <Badge className={`${getCategoryColor(event.category)} shadow-lg backdrop-blur-sm`}>
              {event.category}
            </Badge>
          </div>
          
          {/* Price Tag */}
          <div className="absolute bottom-3 left-3 z-10">
            <div className="bg-white/95 backdrop-blur-sm px-4 py-2 rounded-full shadow-lg">
              <span className="text-lg font-bold text-gray-900">
                {formatCurrency(event.ticketPrice)}
              </span>
            </div>
          </div>

          {/* Status Badges */}
          {(isPast || isSoldOut) && (
            <div className="absolute top-3 left-3 z-10">
              {isPast ? (
                <Badge variant="danger" className="shadow-lg">Event Ended</Badge>
              ) : (
                <Badge variant="warning" className="shadow-lg">Sold Out</Badge>
              )}
            </div>
          )}
        </div>

        {/* Content Section */}
        <div className="p-5">
          <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">
            {event.name}
          </h3>
          
          {event.description && (
            <p className="text-sm text-gray-600 mb-3 line-clamp-2">
              {event.description}
            </p>
          )}

          <div className="space-y-2 text-sm text-gray-600 mb-4">
            <div className="flex items-center">
              <svg className="w-4 h-4 mr-2 text-blue-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span className="line-clamp-1">{event.venue}</span>
            </div>
            
            <div className="flex items-center">
              <svg className="w-4 h-4 mr-2 text-green-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span className="line-clamp-1">{formatDateTime(event.dateTime)}</span>
            </div>
          </div>
          
          <div className="flex items-center justify-between pt-3 border-t">
            <div className="flex items-center">
              <svg className="w-4 h-4 mr-1 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
              <span className={`font-semibold text-sm ${event.seatsAvailable < 10 ? 'text-red-600' : 'text-gray-900'}`}>
                {event.seatsAvailable} seats
              </span>
            </div>
            
            <div className="text-blue-600 font-semibold text-sm group-hover:translate-x-1 transition-transform flex items-center">
              View Details 
              <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}
