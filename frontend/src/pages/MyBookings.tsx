import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { bookingsAPI } from '../api';
import Layout from '../components/layout/Layout';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Loading from '../components/ui/Loading';
import EmptyState from '../components/ui/EmptyState';
import { formatDateTime, formatCurrency, getStatusColor, isEventPast } from '../utils/formatters';

export default function MyBookings() {
  const queryClient = useQueryClient();

  const { data: bookings, isLoading } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: () => bookingsAPI.getMyBookings(),
  });

  const cancelMutation = useMutation({
    mutationFn: (bookingId: string) => bookingsAPI.cancel(bookingId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      alert('Booking cancelled successfully');
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to cancel booking');
    },
  });

  const handleCancel = (bookingId: string, eventName: string) => {
    if (window.confirm(`Are you sure you want to cancel your booking for "${eventName}"?`)) {
      cancelMutation.mutate(bookingId);
    }
  };

  if (isLoading) return <Loading fullScreen />;

  const bookingsList = bookings?.data || [];

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">My Bookings</h1>
          <p className="text-gray-600">View and manage your event bookings</p>
        </div>

        {bookingsList.length === 0 ? (
          <EmptyState
            icon={<span className="text-6xl">🎫</span>}
            title="No bookings yet"
            description="Start exploring events and book your first ticket!"
            action={
              <Button onClick={() => window.location.href = '/'}>
                Browse Events
              </Button>
            }
          />
        ) : (
          <div className="space-y-4">
            {bookingsList.map((booking) => {
              const event = booking.event;
              if (!event) return null;

              const isPast = isEventPast(event.dateTime);
              const canCancel = booking.status === 'CONFIRMED' && !isPast;

              return (
                <Card key={booking.id} className="p-6">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-start gap-3 mb-3">
                        <div className="flex-1">
                          <h3 className="text-xl font-semibold text-gray-900 mb-1">
                            {event.name}
                          </h3>
                          <div className="flex flex-wrap gap-2 mb-2">
                            <Badge className={getStatusColor(booking.status)}>
                              {booking.status}
                            </Badge>
                            {isPast && (
                              <Badge variant="info">Event Ended</Badge>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                        <div className="flex items-center text-gray-600">
                          <span className="mr-2">📍</span>
                          {event.venue}
                        </div>
                        <div className="flex items-center text-gray-600">
                          <span className="mr-2">📅</span>
                          {formatDateTime(event.dateTime)}
                        </div>
                        <div className="flex items-center text-gray-600">
                          <span className="mr-2">🎫</span>
                          {booking.tickets} ticket(s)
                        </div>
                        <div className="flex items-center text-gray-600">
                          <span className="mr-2">💰</span>
                          <span className="font-semibold text-gray-900">
                            {formatCurrency(Number(booking.totalPrice))}
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-gray-500 mt-3">
                        Booked on: {formatDateTime(booking.bookedAt)}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2 md:items-end">
                      {canCancel && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleCancel(booking.id, event.name)}
                          isLoading={cancelMutation.isPending}
                        >
                          Cancel Booking
                        </Button>
                      )}
                      {booking.status === 'CANCELLED' && (
                        <span className="text-sm text-gray-500">
                          Booking cancelled
                        </span>
                      )}
                      {!canCancel && booking.status === 'CONFIRMED' && isPast && (
                        <span className="text-sm text-gray-500">
                          Event has ended
                        </span>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
