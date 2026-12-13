import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { eventsAPI } from '../api';
import type { Event } from '../types';
import Layout from '../components/layout/Layout';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Loading from '../components/ui/Loading';
import Badge from '../components/ui/Badge';
import { formatDateTime, formatCurrency, getCategoryColor } from '../utils/formatters';

interface EventFormState {
  eventCode: string;
  name: string;
  venue: string;
  category: Event['category'];
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: string;
}

const emptyForm: EventFormState = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'CONCERT',
  dateTime: '',
  ticketPrice: '',
  seatsAvailable: '',
};

function toDateTimeLocal(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toPayload(form: EventFormState) {
  return {
    eventCode: form.eventCode,
    name: form.name,
    venue: form.venue,
    category: form.category,
    dateTime: new Date(form.dateTime).toISOString(),
    ticketPrice: parseFloat(form.ticketPrice),
    seatsAvailable: parseInt(form.seatsAvailable, 10),
  };
}

interface EventFormFieldsProps {
  value: EventFormState;
  onChange: (value: EventFormState) => void;
}

function EventFormFields({ value, onChange }: EventFormFieldsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Input
        label="Event Code"
        required
        value={value.eventCode}
        onChange={(e) => onChange({ ...value, eventCode: e.target.value })}
        placeholder="e.g., EVT001"
      />
      <Input
        label="Event Name"
        required
        value={value.name}
        onChange={(e) => onChange({ ...value, name: e.target.value })}
        placeholder="e.g., Rock Concert 2026"
      />
      <Input
        label="Venue"
        required
        value={value.venue}
        onChange={(e) => onChange({ ...value, venue: e.target.value })}
        placeholder="e.g., Madison Square Garden"
      />
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Category
        </label>
        <select
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          value={value.category}
          onChange={(e) =>
            onChange({
              ...value,
              category: e.target.value as Event['category'],
            })
          }
          required
        >
          <option value="CONCERT">Concert</option>
          <option value="CONFERENCE">Conference</option>
          <option value="SPORTS">Sports</option>
          <option value="THEATRE">Theatre</option>
          <option value="OTHER">Other</option>
        </select>
      </div>
      <Input
        label="Date & Time"
        type="datetime-local"
        required
        value={value.dateTime}
        onChange={(e) => onChange({ ...value, dateTime: e.target.value })}
      />
      <Input
        label="Ticket Price (₹)"
        type="number"
        min="0"
        step="0.01"
        required
        value={value.ticketPrice}
        onChange={(e) => onChange({ ...value, ticketPrice: e.target.value })}
        placeholder="e.g., 1500"
      />
      <Input
        label="Seats Available"
        type="number"
        min="0"
        required
        value={value.seatsAvailable}
        onChange={(e) => onChange({ ...value, seatsAvailable: e.target.value })}
        placeholder="e.g., 100"
      />
    </div>
  );
}

export default function Admin() {
  const queryClient = useQueryClient();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showAddSeatsModal, setShowAddSeatsModal] = useState<string | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState(50);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);

  // Form state
  const [formData, setFormData] = useState<EventFormState>(emptyForm);
  const [editData, setEditData] = useState<EventFormState>(emptyForm);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-events'],
    queryFn: () => eventsAPI.getAll(1, 50),
  });

  const createMutation = useMutation({
    mutationFn: () => eventsAPI.create(toPayload(formData)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      alert('Event created successfully!');
      setShowCreateForm(false);
      setFormData(emptyForm);
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to create event');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: ReturnType<typeof toPayload> }) =>
      eventsAPI.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['event'] });
      alert('Event updated successfully!');
      setEditingEvent(null);
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to update event');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => eventsAPI.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      alert('Event deleted successfully');
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to delete event');
    },
  });

  const addSeatsMutation = useMutation({
    mutationFn: ({ id, seats }: { id: string; seats: number }) =>
      eventsAPI.addSeats(id, seats),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      setShowAddSeatsModal(null);
      setSeatsToAdd(50);
      alert('Seats added successfully!');
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to add seats');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate();
  };

  const handleEdit = (event: Event) => {
    setEditingEvent(event);
    setEditData({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toDateTimeLocal(event.dateTime),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    });
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent) return;
    updateMutation.mutate({
      id: editingEvent.id,
      data: toPayload(editData),
    });
  };

  const handleDelete = (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to delete "${name}"?`)) {
      deleteMutation.mutate(id);
    }
  };

  if (isLoading) return <Loading fullScreen />;

  const events = data?.data.data || [];

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Dashboard</h1>
            <p className="text-gray-600">Manage events and bookings</p>
          </div>
          <Button onClick={() => setShowCreateForm(!showCreateForm)}>
            {showCreateForm ? 'Cancel' : '+ Create Event'}
          </Button>
        </div>

        {/* Create Event Form */}
        {showCreateForm && (
          <Card className="p-6 mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Create New Event</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <EventFormFields value={formData} onChange={setFormData} />
              <Button type="submit" isLoading={createMutation.isPending} className="w-full">
                {createMutation.isPending ? 'Creating...' : 'Create Event'}
              </Button>
            </form>
          </Card>
        )}

        {/* Events List */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900">All Events</h2>
          {events.map((event) => (
            <Card key={event.id} className="p-6">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-start gap-3 mb-2">
                    <h3 className="text-xl font-semibold text-gray-900">{event.name}</h3>
                    <Badge className={getCategoryColor(event.category)}>
                      {event.category}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-600">
                    <div>📍 {event.venue}</div>
                    <div>📅 {formatDateTime(event.dateTime)}</div>
                    <div>💰 {formatCurrency(event.ticketPrice)}</div>
                    <div>🪑 {event.seatsAvailable} seats</div>
                    <div className="col-span-2">Code: {event.eventCode}</div>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleEdit(event)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => setShowAddSeatsModal(event.id)}
                  >
                    Add Seats
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => handleDelete(event.id, event.name)}
                    isLoading={deleteMutation.isPending}
                  >
                    Delete
                  </Button>
                </div>
              </div>

              {/* Edit Event Form */}
              {editingEvent?.id === event.id && (
                <div className="mt-4 p-4 bg-primary-50 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-3">Update Event</h4>
                  <form onSubmit={handleUpdate} className="space-y-4">
                    <EventFormFields value={editData} onChange={setEditData} />
                    <div className="flex gap-3">
                      <Button type="submit" isLoading={updateMutation.isPending}>
                        {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setEditingEvent(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                </div>
              )}

              {/* Add Seats Modal */}
              {showAddSeatsModal === event.id && (
                <div className="mt-4 p-4 bg-primary-50 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-3">Add Seats to Event</h4>
                  <div className="flex gap-3 items-end">
                    <Input
                      type="number"
                      min="1"
                      value={seatsToAdd}
                      onChange={(e) => setSeatsToAdd(parseInt(e.target.value) || 50)}
                      label="Number of seats to add"
                    />
                    <Button
                      onClick={() => addSeatsMutation.mutate({ id: event.id, seats: seatsToAdd })}
                      isLoading={addSeatsMutation.isPending}
                    >
                      Add
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => setShowAddSeatsModal(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      </div>
    </Layout>
  );
}
