import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { eventsAPI, bookingsAPI } from '../api';
import { useAuthStore } from '../store/authStore';
import Layout from '../components/layout/Layout';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Loading from '../components/ui/Loading';
import { formatDateTime, formatCurrency, getCategoryColor, isEventPast } from '../utils/formatters';

export default function EventDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuthStore();
  const [tickets, setTickets] = useState(1);
  const [showBookingForm, setShowBookingForm] = useState(false);

  const { data: event, isLoading } = useQuery({
    queryKey: ['event', id],
    queryFn: () => eventsAPI.getById(id!),
    enabled: !!id,
  });

  const bookMutation = useMutation({
    mutationFn: () => bookingsAPI.book(id!, tickets),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event', id] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      alert('Booking successful! Check "My Bookings" to view your tickets.');
      setShowBookingForm(false);
      setTickets(1);
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Booking failed. Please try again.');
    },
  });

  if (isLoading) return <Loading fullScreen />;
  if (!event) return null;

  const eventData = event.data;
  const isPast = isEventPast(eventData.dateTime);
  const isSoldOut = eventData.seatsAvailable === 0;
  const canBook = !isPast && !isSoldOut && isAuthenticated;
  const totalPrice = eventData.ticketPrice * tickets;

  const handleBooking = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setShowBookingForm(true);
  };

  const confirmBooking = () => {
    if (tickets < 1 || tickets > eventData.seatsAvailable) {
      alert(`Please enter a valid number of tickets (1-${eventData.seatsAvailable})`);
      return;
    }
    bookMutation.mutate();
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Card className="p-8">
          {/* Header */}
          <div className="mb-6">
            <div className="flex items-start justify-between mb-4">
              <h1 className="text-3xl font-bold text-gray-900 flex-1">
                {eventData.name}
              </h1>
              <Badge className={getCategoryColor(eventData.category)}>
                {eventData.category}
              </Badge>
            </div>
            
            <p className="text-gray-500 text-sm">Event Code: {eventData.eventCode}</p>
          </div>

          {/* Event Details */}
          <div className="space-y-6 mb-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-start space-x-3">
                <span className="text-2xl">📍</span>
                <div>
                  <p className="text-sm text-gray-500">Venue</p>
                  <p className="text-lg font-medium text-gray-900">{eventData.venue}</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <span className="text-2xl">📅</span>
                <div>
                  <p className="text-sm text-gray-500">Date & Time</p>
                  <p className="text-lg font-medium text-gray-900">
                    {formatDateTime(eventData.dateTime)}
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <span className="text-2xl">💰</span>
                <div>
                  <p className="text-sm text-gray-500">Ticket Price</p>
                  <p className="text-lg font-medium text-gray-900">
                    {formatCurrency(eventData.ticketPrice)}
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <span className="text-2xl">🪑</span>
                <div>
                  <p className="text-sm text-gray-500">Seats Available</p>
                  <p className="text-lg font-medium text-gray-900">
                    {eventData.seatsAvailable}
                    {isSoldOut && <Badge variant="danger" className="ml-2">Sold Out</Badge>}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Booking Section */}
          {isPast ? (
            <div className="bg-gray-100 rounded-lg p-6 text-center">
              <Badge variant="danger" className="mb-2">Event Ended</Badge>
              <p className="text-gray-600">This event has already taken place</p>
            </div>
          ) : isSoldOut ? (
            <div className="bg-yellow-50 rounded-lg p-6 text-center">
              <Badge variant="warning" className="mb-2">Sold Out</Badge>
              <p className="text-gray-600">All tickets for this event have been sold</p>
            </div>
          ) : !showBookingForm ? (
            <Button
              onClick={handleBooking}
              className="w-full text-lg py-4"
              size="lg"
            >
              {isAuthenticated ? 'Book Tickets' : 'Sign In to Book'}
            </Button>
          ) : (
            <Card className="p-6 bg-primary-50 border-primary-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Complete Your Booking
              </h3>
              
              <div className="space-y-4">
                <Input
                  type="number"
                  label="Number of Tickets"
                  min={1}
                  max={eventData.seatsAvailable}
                  value={tickets}
                  onChange={(e) => setTickets(parseInt(e.target.value) || 1)}
                />

                <div className="bg-white rounded-lg p-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Ticket Price:</span>
                    <span className="font-medium">{formatCurrency(eventData.ticketPrice)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Quantity:</span>
                    <span className="font-medium">{tickets}</span>
                  </div>
                  <div className="border-t pt-2 flex justify-between">
                    <span className="font-semibold text-gray-900">Total:</span>
                    <span className="font-bold text-primary-600 text-lg">
                      {formatCurrency(totalPrice)}
                    </span>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button
                    onClick={confirmBooking}
                    isLoading={bookMutation.isPending}
                    className="flex-1"
                  >
                    {bookMutation.isPending ? 'Processing...' : 'Confirm Booking'}
                  </Button>
                  <Button
                    onClick={() => setShowBookingForm(false)}
                    variant="secondary"
                    disabled={bookMutation.isPending}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </Card>
      </div>
    </Layout>
  );
}
