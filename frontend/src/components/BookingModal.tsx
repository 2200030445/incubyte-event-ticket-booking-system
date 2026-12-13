import React, { useState } from 'react';
import { X, Ticket, Calendar, MapPin, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Event } from '../types';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

interface BookingModalProps {
  event: Event | null;
  isOpen: boolean;
  onClose: () => void;
  onBookingSuccess: () => void;
  openAuthModal: () => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  event,
  isOpen,
  onClose,
  onBookingSuccess,
  openAuthModal,
}) => {
  const { isAuthenticated } = useAuth();
  const [ticketCount, setTicketCount] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<boolean>(false);
  const [bookedData, setBookedData] = useState<any>(null);

  if (!isOpen || !event) return null;

  const totalPrice = (event.ticket_price * ticketCount).toFixed(2);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onClose();
      openAuthModal();
      return;
    }

    if (ticketCount < 1 || ticketCount > event.seats_available) {
      setError(`Please select between 1 and ${event.seats_available} tickets.`);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await api.bookTickets(event.id, ticketCount);
      setBookedData(result);
      setConfirmed(true);
      onBookingSuccess();
    } catch (err: any) {
      setError(err.message || 'Failed to book tickets');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setConfirmed(false);
    setBookedData(null);
    setTicketCount(1);
    setError(null);
    onClose();
  };

  const eventDate = new Date(event.date_time).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden p-6 sm:p-8">
        {/* Glow header */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-full blur-sm" />

        <button
          onClick={handleReset}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {confirmed ? (
          /* Confirmation Success View */
          <div className="text-center py-4 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <h3 className="text-2xl font-extrabold text-white">Booking Confirmed!</h3>
            <p className="text-xs text-slate-400 mt-1">
              Your tickets have been reserved and seats have been allocated.
            </p>

            <div className="mt-6 bg-slate-950 border border-slate-800 rounded-2xl p-4 text-left space-y-2.5 text-xs">
              <div className="flex justify-between pb-2 border-b border-slate-800/80">
                <span className="text-slate-400">Event:</span>
                <span className="font-semibold text-white">{event.name}</span>
              </div>
              <div className="flex justify-between pb-2 border-b border-slate-800/80">
                <span className="text-slate-400">Date & Time:</span>
                <span className="font-semibold text-slate-200">{eventDate}</span>
              </div>
              <div className="flex justify-between pb-2 border-b border-slate-800/80">
                <span className="text-slate-400">Tickets Booked:</span>
                <span className="font-bold text-indigo-400">{bookedData?.tickets || ticketCount} Tickets</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Total Paid:</span>
                <span className="font-extrabold text-emerald-400 text-sm">
                  ${(bookedData?.total_price || totalPrice)}
                </span>
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                onClick={handleReset}
                className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg shadow-indigo-600/30 transition"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* Standard Booking Form */
          <div>
            <div className="mb-6">
              <span className="text-[11px] font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                {event.event_code}
              </span>
              <h3 className="text-xl sm:text-2xl font-extrabold text-white mt-1.5 line-clamp-2">
                {event.name}
              </h3>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 mt-2">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-indigo-400" /> {eventDate}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-500" /> {event.venue}
                </span>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {!isAuthenticated && (
              <div className="mb-4 p-3 bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs rounded-xl flex items-center justify-between">
                <span>You must be signed in to book tickets.</span>
                <button
                  onClick={() => {
                    onClose();
                    openAuthModal();
                  }}
                  className="font-bold underline ml-2"
                >
                  Sign In
                </button>
              </div>
            )}

            <form onSubmit={handleBook} className="space-y-5">
              {/* Ticket Quantity Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2 flex items-center justify-between">
                  <span>Select Ticket Quantity</span>
                  <span className="text-slate-400 font-normal">
                    {event.seats_available} seats remaining
                  </span>
                </label>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setTicketCount((prev) => Math.max(1, prev - 1))}
                    disabled={ticketCount <= 1}
                    className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-white font-bold flex items-center justify-center disabled:opacity-40 transition"
                  >
                    -
                  </button>
                  <div className="flex-1 bg-slate-950 border border-slate-800 rounded-xl py-2 px-4 text-center font-bold text-lg text-white">
                    {ticketCount}
                  </div>
                  <button
                    type="button"
                    onClick={() => setTicketCount((prev) => Math.min(event.seats_available, prev + 1))}
                    disabled={ticketCount >= event.seats_available}
                    className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-white font-bold flex items-center justify-center disabled:opacity-40 transition"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Price Calculation breakdown */}
              <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800 space-y-2 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Price per ticket:</span>
                  <span className="font-semibold text-slate-200">${event.ticket_price.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Quantity:</span>
                  <span className="font-semibold text-slate-200">{ticketCount}</span>
                </div>
                <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-sm">
                  <span className="font-bold text-white">Total Amount:</span>
                  <span className="font-extrabold text-lg text-indigo-400">${totalPrice}</span>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading || event.seats_available <= 0}
                className="w-full py-3 px-4 bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-extrabold text-sm rounded-xl shadow-lg shadow-indigo-600/30 transition duration-150 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? (
                  'Processing Reservation...'
                ) : (
                  <>
                    <Ticket className="w-4 h-4" />
                    <span>Confirm Booking (${totalPrice})</span>
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
