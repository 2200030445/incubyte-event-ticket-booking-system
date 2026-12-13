import React, { useState, useEffect } from 'react';
import { Booking } from '../types';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Layers, Calendar, MapPin, Ticket, AlertTriangle, CheckCircle, XCircle, RefreshCw } from 'lucide-react';

interface MyBookingsProps {
  onRefreshEvents: () => void;
}

export const MyBookings: React.FC<MyBookingsProps> = ({ onRefreshEvents }) => {
  const { isAuthenticated } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [cancelModalBooking, setCancelModalBooking] = useState<Booking | null>(null);

  const fetchBookings = async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.getMyBookings();
      setBookings(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [isAuthenticated]);

  const handleConfirmCancel = async () => {
    if (!cancelModalBooking) return;
    setCancellingId(cancelModalBooking.id);
    try {
      await api.cancelBooking(cancelModalBooking.id);
      setCancelModalBooking(null);
      await fetchBookings();
      onRefreshEvents();
    } catch (err: any) {
      alert(err.message || 'Failed to cancel booking');
    } finally {
      setCancellingId(null);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="p-8 bg-slate-900 border border-slate-800 rounded-3xl">
          <Layers className="w-12 h-12 text-slate-500 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white">Sign In to View Bookings</h3>
          <p className="text-xs text-slate-400 mt-2 max-w-sm mx-auto">
            You need to be signed in to manage your purchased event tickets and booking history.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
            <Layers className="w-7 h-7 text-indigo-400" /> My Bookings
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Track and manage your upcoming reservations and past ticket history.
          </p>
        </div>

        <button
          onClick={fetchBookings}
          disabled={loading}
          className="flex items-center gap-2 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-semibold text-slate-300 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs rounded-2xl mb-6">
          {error}
        </div>
      )}

      {/* Loading state */}
      {loading && bookings.length === 0 ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-32 bg-slate-900/60 border border-slate-800/60 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/40 border border-slate-800/80 rounded-3xl">
          <Ticket className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white">No Bookings Found</h3>
          <p className="text-xs text-slate-400 mt-1">
            You haven't reserved any tickets yet. Explore upcoming events to get started!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isCancelled = booking.status === 'cancelled';
            const eventTime = booking.event_date_time ? new Date(booking.event_date_time).getTime() : 0;
            const isEventPast = eventTime <= Date.now();

            const formattedBookingDate = new Date(booking.booking_date).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            });

            const formattedEventDate = booking.event_date_time
              ? new Date(booking.event_date_time).toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                })
              : 'N/A';

            return (
              <div
                key={booking.id}
                className={`p-5 sm:p-6 rounded-2xl border transition-all duration-150 ${
                  isCancelled
                    ? 'bg-slate-950/60 border-slate-900 opacity-75'
                    : 'bg-slate-900 border-slate-800 hover:border-slate-700 shadow-xl'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* Left: Info */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                          isCancelled
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        }`}
                      >
                        {isCancelled ? (
                          <>
                            <XCircle className="w-3 h-3" /> Cancelled
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-3 h-3" /> Confirmed
                          </>
                        )}
                      </span>

                      {booking.event_code && (
                        <span className="font-mono text-[11px] text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                          {booking.event_code}
                        </span>
                      )}

                      <span className="text-[11px] text-slate-500">
                        Booked on {formattedBookingDate}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-white">
                      {booking.event_name || 'Event Ticket'}
                    </h3>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                        <span>{formattedEventDate}</span>
                      </div>
                      {booking.venue && (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-500" />
                          <span>{booking.venue}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Pricing & Cancel Action */}
                  <div className="flex items-center justify-between md:justify-end gap-6 pt-3 md:pt-0 border-t md:border-t-0 border-slate-800">
                    <div className="text-left md:text-right">
                      <p className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider">
                        {booking.tickets} {booking.tickets === 1 ? 'Ticket' : 'Tickets'}
                      </p>
                      <p className="text-xl font-extrabold text-white">
                        ${booking.total_price.toFixed(2)}
                      </p>
                    </div>

                    <div>
                      {isCancelled ? (
                        <span className="text-xs text-slate-500 italic">Seats returned</span>
                      ) : isEventPast ? (
                        <span className="text-xs text-slate-500 italic">Event completed</span>
                      ) : (
                        <button
                          onClick={() => setCancelModalBooking(booking)}
                          className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 transition shadow-lg shadow-rose-950/20"
                        >
                          Cancel Booking
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {cancelModalBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-xl font-bold text-white">Cancel This Booking?</h3>
            <p className="text-xs text-slate-400 mt-2">
              Are you sure you want to cancel your booking for <strong className="text-white">{cancelModalBooking.event_name}</strong>?
              Your <strong className="text-white">{cancelModalBooking.tickets} tickets</strong> will be immediately released back to the event seat inventory.
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setCancelModalBooking(null)}
                disabled={cancellingId !== null}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition"
              >
                Keep Booking
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={cancellingId !== null}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-rose-600/30 transition"
              >
                {cancellingId ? 'Cancelling...' : 'Yes, Cancel Reservation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
