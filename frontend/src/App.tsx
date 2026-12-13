import React, { useState, useEffect, useCallback } from 'react';
import { Event, SearchFilters } from './types';
import { api } from './services/api';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { EventFilters } from './components/EventFilters';
import { EventCard } from './components/EventCard';
import { BookingModal } from './components/BookingModal';
import { MyBookings } from './components/MyBookings';
import { AdminPanel } from './components/AdminPanel';
import { AuthModal } from './components/AuthModal';
import { Calendar, AlertCircle, RefreshCw } from 'lucide-react';

export const App: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<'events' | 'bookings' | 'admin'>('events');

  // Events & Search State
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<SearchFilters>({
    name: '',
    venue: '',
    category: '',
    startDate: undefined,
    endDate: undefined,
    minPrice: undefined,
    maxPrice: undefined,
  });

  // Modal States
  const [bookingEvent, setBookingEvent] = useState<Event | null>(null);
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const hasActiveFilters = Object.values(filters).some((v) => v !== '' && v !== undefined);
      let data: Event[];
      if (hasActiveFilters) {
        data = await api.searchEvents(filters);
      } else {
        data = await api.getUpcomingEvents();
      }
      setEvents(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch events');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleResetFilters = () => {
    setFilters({
      name: '',
      venue: '',
      category: '',
      startDate: undefined,
      endDate: undefined,
      minPrice: undefined,
      maxPrice: undefined,
    });
  };

  const handleSelectCategory = (category: string) => {
    setFilters((prev) => ({
      ...prev,
      category: prev.category === category ? '' : category,
    }));
  };

  const activeFiltersCount = Object.entries(filters).filter(([_, v]) => v !== '' && v !== undefined).length;

  const handleOpenAuth = (mode: 'login' | 'register' = 'login') => {
    setAuthModalMode(mode);
    setShowAuthModal(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      {/* Navbar */}
      <Navbar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        openAuthModal={handleOpenAuth}
      />

      {/* Main Content Area */}
      <main className="flex-1 pb-16">
        {currentTab === 'events' && (
          <>
            <Hero
              events={events}
              onSelectCategory={handleSelectCategory}
              selectedCategory={filters.category || ''}
            />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              {/* Search & Filter Component */}
              <EventFilters
                filters={filters}
                onChange={setFilters}
                onReset={handleResetFilters}
                activeCount={activeFiltersCount}
              />

              {/* Error Alert */}
              {error && (
                <div className="mb-6 p-4 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                  <button
                    onClick={fetchEvents}
                    className="underline hover:text-white font-semibold ml-2"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Section Header */}
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                    {filters.category
                      ? `${filters.category.charAt(0).toUpperCase() + filters.category.slice(1)} Events`
                      : 'Upcoming Events'}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Showing {events.length} {events.length === 1 ? 'event' : 'events'} available for booking
                  </p>
                </div>

                <button
                  onClick={fetchEvents}
                  disabled={loading}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-semibold text-slate-300 transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>

              {/* Grid of Events */}
              {loading && events.length === 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div
                      key={i}
                      className="h-80 bg-slate-900/60 border border-slate-800/60 rounded-2xl animate-pulse"
                    />
                  ))}
                </div>
              ) : events.length === 0 ? (
                <div className="text-center py-20 bg-slate-900/40 border border-slate-800 rounded-3xl">
                  <Calendar className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                  <h3 className="text-lg font-bold text-white">No Events Found</h3>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                    No events matched your current search criteria. Try adjusting or resetting your filters.
                  </p>
                  {activeFiltersCount > 0 && (
                    <button
                      onClick={handleResetFilters}
                      className="mt-4 px-4 py-2 bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 rounded-xl text-xs font-semibold hover:bg-indigo-600/30 transition"
                    >
                      Clear All Filters
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {events.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      onBook={(evt) => setBookingEvent(evt)}
                    />
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {currentTab === 'bookings' && (
          <MyBookings onRefreshEvents={fetchEvents} />
        )}

        {currentTab === 'admin' && (
          <AdminPanel onEventsUpdated={fetchEvents} />
        )}
      </main>

      {/* Booking Modal */}
      <BookingModal
        event={bookingEvent}
        isOpen={!!bookingEvent}
        onClose={() => setBookingEvent(null)}
        onBookingSuccess={() => {
          fetchEvents();
        }}
        openAuthModal={() => handleOpenAuth('login')}
      />

      {/* Auth Modal */}
      <AuthModal
        isOpen={showAuthModal}
        initialMode={authModalMode}
        onClose={() => setShowAuthModal(false)}
        onSuccess={() => {
          fetchEvents();
        }}
      />

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-8 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-slate-300">EventPass</span>
            <span>• Full-Stack TDD Event Ticket Booking System</span>
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <span>Clean Architecture</span>
            <span>•</span>
            <span>TDD Red-Green-Refactor</span>
            <span>•</span>
            <span>SQLite & TypeScript</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
