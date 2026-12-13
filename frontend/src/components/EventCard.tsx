import React from 'react';
import { Calendar, Clock, MapPin, Users, PlusCircle, Edit3, Trash2 } from 'lucide-react';
import { Event } from '../types';
import { useAuth } from '../context/AuthContext';

interface EventCardProps {
  event: Event;
  onBook: (event: Event) => void;
  onEdit?: (event: Event) => void;
  onDelete?: (eventId: number) => void;
  onAddSeats?: (event: Event) => void;
}

export const EventCard: React.FC<EventCardProps> = ({
  event,
  onBook,
  onEdit,
  onDelete,
  onAddSeats,
}) => {
  const { isAdmin } = useAuth();

  const eventDate = new Date(event.date_time);
  const isPast = eventDate.getTime() <= Date.now();
  const isSoldOut = event.seats_available <= 0;
  const canBook = !isPast && !isSoldOut;

  // Format date and time
  const formattedDate = eventDate.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const formattedTime = eventDate.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  // Calculate percentage of seats remaining
  const capacityPercent = Math.min(
    100,
    Math.max(0, Math.round((event.seats_available / (event.total_seats || event.seats_available || 1)) * 100))
  );

  const getCategoryTheme = (cat: string) => {
    switch (cat.toLowerCase()) {
      case 'concert':
        return 'from-pink-500/20 to-rose-500/20 text-pink-300 border-pink-500/30';
      case 'conference':
        return 'from-blue-500/20 to-cyan-500/20 text-cyan-300 border-cyan-500/30';
      case 'sports':
        return 'from-emerald-500/20 to-teal-500/20 text-emerald-300 border-emerald-500/30';
      case 'theatre':
        return 'from-amber-500/20 to-orange-500/20 text-amber-300 border-amber-500/30';
      default:
        return 'from-indigo-500/20 to-purple-500/20 text-indigo-300 border-indigo-500/30';
    }
  };

  return (
    <div className="group relative bg-slate-900 border border-slate-800 hover:border-slate-700/80 rounded-2xl overflow-hidden shadow-xl hover:shadow-2xl hover:shadow-indigo-500/10 transition-all duration-200 flex flex-col justify-between">
      {/* Top Banner accent */}
      <div className="p-5 sm:p-6 pb-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider border bg-gradient-to-r ${getCategoryTheme(event.category)}`}>
            {event.category}
          </span>
          <span className="text-[11px] font-mono text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
            {event.event_code}
          </span>
        </div>

        <h3 className="font-bold text-lg sm:text-xl text-white group-hover:text-indigo-300 transition line-clamp-2">
          {event.name}
        </h3>

        {/* Venue */}
        <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-2">
          <MapPin className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
          <span className="truncate">{event.venue}</span>
        </div>

        {/* Date and Time */}
        <div className="flex items-center gap-4 text-xs text-slate-300 mt-3 pt-3 border-t border-slate-800/80">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-indigo-400" />
            <span>{formattedDate}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-purple-400" />
            <span>{formattedTime}</span>
          </div>
        </div>

        {/* Seat Availability Bar */}
        <div className="mt-4 bg-slate-950/80 p-3 rounded-xl border border-slate-800/80">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-400 flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-slate-500" /> Seats Available:
            </span>
            <span className="font-bold text-white">
              {event.seats_available} <span className="text-slate-500 font-normal">/ {event.total_seats || event.seats_available}</span>
            </span>
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                isSoldOut
                  ? 'bg-rose-500'
                  : capacityPercent < 20
                  ? 'bg-amber-500'
                  : 'bg-indigo-500'
              }`}
              style={{ width: `${capacityPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Bottom Action Footer */}
      <div className="p-5 sm:p-6 pt-0">
        <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-800/80">
          <div>
            <p className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider">Price per ticket</p>
            <p className="text-xl font-extrabold text-white">
              ${event.ticket_price.toFixed(2)}
            </p>
          </div>

          <button
            onClick={() => onBook(event)}
            disabled={!canBook}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-lg transition-all duration-150 flex items-center gap-1.5 ${
              canBook
                ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30 hover:scale-[1.02]'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            {isPast ? 'Event Ended' : isSoldOut ? 'Sold Out' : 'Book Tickets'}
          </button>
        </div>

        {/* Admin Quick Action Strip */}
        {isAdmin && (
          <div className="mt-3 pt-3 border-t border-slate-800/60 flex items-center justify-between text-xs text-purple-300">
            <span className="text-[11px] font-semibold flex items-center gap-1">
              Admin Controls:
            </span>
            <div className="flex items-center gap-1.5">
              {onAddSeats && (
                <button
                  onClick={() => onAddSeats(event)}
                  title="Add Seats"
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-purple-900/40 text-purple-300 hover:text-white transition"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                </button>
              )}
              {onEdit && (
                <button
                  onClick={() => onEdit(event)}
                  title="Edit Event"
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-indigo-900/40 text-indigo-300 hover:text-white transition"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              )}
              {onDelete && (
                <button
                  onClick={() => onDelete(event.id)}
                  title="Delete Event"
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/40 text-rose-300 hover:text-white transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
