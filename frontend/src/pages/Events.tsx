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
  const [venue, setVenue] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [priceMin, setPriceMin] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const hasFilters = Boolean(
    searchTerm ||
      category ||
      venue ||
      dateFrom ||
      dateTo ||
      priceMin ||
      priceMax,
  );

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: [
      'events',
      page,
      searchTerm,
      category,
      venue,
      dateFrom,
      dateTo,
      priceMin,
      priceMax,
    ],
    queryFn: () => {
      if (hasFilters) {
        return eventsAPI.search({
          name: searchTerm || undefined,
          category: category || undefined,
          venue: venue || undefined,
          dateFrom: dateFrom ? `${dateFrom}T00:00:00` : undefined,
          dateTo: dateTo ? `${dateTo}T23:59:59` : undefined,
          priceMin: priceMin ? Number(priceMin) : undefined,
          priceMax: priceMax ? Number(priceMax) : undefined,
          page,
          limit: 12,
        });
      }
      return eventsAPI.getAll(page, 12);
    },
    retry: 2,
    retryDelay: 1000,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setCategory('');
    setVenue('');
    setDateFrom('');
    setDateTo('');
    setPriceMin('');
    setPriceMax('');
    setPage(1);
  };

  if (isLoading) return <Loading fullScreen />;

  if (isError) {
    const isNetworkError = !error || (error as any)?.code === 'ERR_NETWORK' || (error as any)?.message?.includes('Network Error');
    
    return (
      <Layout>
        <div className="max-w-7xl mx-auto px-4 py-12">
          <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center animate-fade-in">
            <div className="text-6xl mb-4 animate-bounce">⚠️</div>
            <h2 className="text-2xl font-bold text-red-900 mb-2">
              {isNetworkError ? 'Cannot Connect to Server' : 'Failed to Load Events'}
            </h2>
            <p className="text-red-700 mb-6">
              {isNetworkError 
                ? 'Unable to reach the API server. Please check your connection and try again.'
                : 'An error occurred while loading events. Please try again.'}
            </p>
            <Button onClick={() => refetch()}>Retry Connection</Button>
          </div>
        </div>
      </Layout>
    );
  }

  const events = data?.data.data || [];
  const meta = data?.data.meta;

  return (
    <Layout>
      {/* Animated Hero Section */}
      <div className="relative bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 text-white py-20 mb-8 overflow-hidden">
        <div className="absolute inset-0 bg-black opacity-20"></div>
        <div className="absolute inset-0">
          <div className="absolute top-0 -left-4 w-72 h-72 bg-purple-400 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
          <div className="absolute top-0 -right-4 w-72 h-72 bg-yellow-400 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
          <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-400 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>
        </div>
        
        <div className="max-w-7xl mx-auto px-4 relative z-10">
          <h1 className="text-5xl md:text-6xl font-bold mb-4 animate-fade-in-up">
            Discover Amazing Events
          </h1>
          <p className="text-xl md:text-2xl text-blue-100 animate-fade-in-up animation-delay-200">
            Book tickets for concerts, conferences, sports & more
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Search and Filters */}
        <div className="mb-8 bg-white p-6 rounded-xl shadow-lg border border-gray-200 animate-fade-in-up animation-delay-300">
          <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <Input
                type="text"
                placeholder="🔍 Search events by name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <select
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Categories</option>
              <option value="CONCERT">🎵 Concert</option>
              <option value="CONFERENCE">💼 Conference</option>
              <option value="SPORTS">⚽ Sports</option>
              <option value="THEATRE">🎭 Theatre</option>
              <option value="OTHER">🎪 Other</option>
            </select>

            <Button type="submit">Search</Button>

            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowFilters((value) => !value)}
            >
              {showFilters ? 'Hide Filters' : 'More Filters'}
            </Button>

            {hasFilters && (
              <Button
                type="button"
                variant="secondary"
                onClick={clearFilters}
              >
                Clear
              </Button>
            )}
          </form>

          {showFilters && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4 pt-4 border-t border-gray-200">
              <Input
                type="text"
                placeholder="Venue"
                value={venue}
                onChange={(e) => {
                  setVenue(e.target.value);
                  setPage(1);
                }}
              />
              <Input
                type="date"
                label="From date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
              />
              <Input
                type="date"
                label="To date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
              />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  type="number"
                  min="0"
                  placeholder="Min ₹"
                  value={priceMin}
                  onChange={(e) => {
                    setPriceMin(e.target.value);
                    setPage(1);
                  }}
                />
                <Input
                  type="number"
                  min="0"
                  placeholder="Max ₹"
                  value={priceMax}
                  onChange={(e) => {
                    setPriceMax(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Events Grid */}
        {events.length === 0 ? (
          <EmptyState
            icon={<span className="text-6xl animate-bounce">🎭</span>}
            title="No events found"
            description="Try adjusting your search or filters"
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {events.map((event, index) => (
                <div
                  key={event.id}
                  className="animate-fade-in-up"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <EventCard event={event} />
                </div>
              ))}
            </div>

            {/* Pagination */}
            {meta && meta.totalPages > 1 && (
              <div className="flex justify-center items-center gap-4 animate-fade-in">
                <Button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  variant="secondary"
                >
                  ← Previous
                </Button>
                
                <span className="text-gray-700 font-medium">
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

      <style>{`
        @keyframes fade-in-up {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes fade-in {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes blob {
          0% {
            transform: translate(0px, 0px) scale(1);
          }
          33% {
            transform: translate(30px, -50px) scale(1.1);
          }
          66% {
            transform: translate(-20px, 20px) scale(0.9);
          }
          100% {
            transform: translate(0px, 0px) scale(1);
          }
        }

        .animate-fade-in-up {
          animation: fade-in-up 0.6s ease-out forwards;
          opacity: 0;
        }

        .animate-fade-in {
          animation: fade-in 0.6s ease-out;
        }

        .animate-blob {
          animation: blob 7s infinite;
        }

        .animation-delay-200 {
          animation-delay: 200ms;
        }

        .animation-delay-300 {
          animation-delay: 300ms;
        }

        .animation-delay-2000 {
          animation-delay: 2s;
        }

        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
    </Layout>
  );
}
