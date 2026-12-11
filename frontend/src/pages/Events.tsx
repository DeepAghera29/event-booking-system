import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { eventsAPI } from '../api';
import Layout from '../components/layout/Layout';
import EventCard from '../components/events/EventCard';
import Loading from '../components/ui/Loading';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

export default function Events() {
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [category, setCategory] = useState('');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['events', page, searchTerm, category],
    queryFn: () => {
      if (searchTerm || category) {
        return eventsAPI.search({
          name: searchTerm || undefined,
          category: category || undefined,
          page,
          limit: 12,
        });
      }
      return eventsAPI.getAll(page, 12);
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
  };

  if (isLoading) return <Loading fullScreen />;

  if (isError) {
    return (
      <Layout>
        <div className="max-w-7xl mx-auto px-4 py-12">
          <EmptyState
            title="Failed to load events"
            description="Please try again later"
            action={<Button onClick={() => window.location.reload()}>Retry</Button>}
          />
        </div>
      </Layout>
    );
  }

  const events = data?.data.data || [];
  const meta = data?.data.meta;

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Hero Section */}
        <div className="mb-12 text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Discover Amazing Events
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Browse through our curated collection of concerts, conferences, sports events, and more.
          </p>
        </div>

        {/* Search and Filters */}
        <div className="mb-8 bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <Input
                type="text"
                placeholder="Search events by name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <select
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Categories</option>
              <option value="CONCERT">Concert</option>
              <option value="CONFERENCE">Conference</option>
              <option value="SPORTS">Sports</option>
              <option value="THEATRE">Theatre</option>
              <option value="OTHER">Other</option>
            </select>

            <Button type="submit">Search</Button>
            
            {(searchTerm || category) && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setSearchTerm('');
                  setCategory('');
                  setPage(1);
                }}
              >
                Clear
              </Button>
            )}
          </form>
        </div>

        {/* Events Grid */}
        {events.length === 0 ? (
          <EmptyState
            icon={<span className="text-6xl">🎭</span>}
            title="No events found"
            description="Try adjusting your search or filters"
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>

            {/* Pagination */}
            {meta && meta.totalPages > 1 && (
              <div className="flex justify-center items-center gap-4">
                <Button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  variant="secondary"
                >
                  ← Previous
                </Button>
                
                <span className="text-gray-700">
                  Page {page} of {meta.totalPages}
                </span>
                
                <Button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page >= meta.totalPages}
                  variant="secondary"
                >
                  Next →
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
