import React from 'react';
import { Sparkles, Calendar, Ticket, Users, Music, Landmark, Trophy, Theater } from 'lucide-react';
import { Event } from '../types';

interface HeroProps {
  events: Event[];
  onSelectCategory: (category: string) => void;
  selectedCategory: string;
}

export const Hero: React.FC<HeroProps> = ({ events, onSelectCategory, selectedCategory }) => {
  const totalSeats = events.reduce((acc, e) => acc + e.seats_available, 0);
  const totalEvents = events.length;

  const categories = [
    { id: '', label: 'All Categories', icon: Sparkles },
    { id: 'concert', label: 'Concerts', icon: Music },
    { id: 'conference', label: 'Conferences', icon: Landmark },
    { id: 'sports', label: 'Sports', icon: Trophy },
    { id: 'theatre', label: 'Theatre & Arts', icon: Theater },
  ];

  return (
    <div className="relative pt-6 pb-12 sm:pt-10 sm:pb-16 overflow-hidden">
      {/* Background radial highlight */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-gradient-to-tr from-indigo-500/10 via-purple-500/10 to-transparent blur-3xl rounded-full pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold mb-6">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <span>Real-time Event Ticketing & Reservation Platform</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-tight">
          Experience Live Events. <br />
          <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-pink-400 bg-clip-text text-transparent">
            Reserve Your Tickets Instantly.
          </span>
        </h1>

        <p className="mt-4 text-sm sm:text-base text-slate-400 max-w-2xl mx-auto">
          Explore upcoming concerts, industry conferences, sports showdowns, and theatre performances with live seat inventory tracking.
        </p>

        {/* Quick Stats Pill */}
        <div className="mt-8 inline-flex flex-wrap items-center justify-center gap-6 sm:gap-12 bg-slate-900/60 backdrop-blur-md px-6 py-3 rounded-2xl border border-slate-800 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-indigo-400" />
            <span><strong className="text-white text-sm">{totalEvents}</strong> Active Events</span>
          </div>
          <div className="h-4 w-px bg-slate-800 hidden sm:block" />
          <div className="flex items-center gap-2">
            <Ticket className="w-4 h-4 text-purple-400" />
            <span><strong className="text-white text-sm">{totalSeats.toLocaleString()}</strong> Available Seats</span>
          </div>
          <div className="h-4 w-px bg-slate-800 hidden sm:block" />
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-400" />
            <span><strong className="text-white text-sm">Instant</strong> Ticket Confirmation</span>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const isSelected = selectedCategory.toLowerCase() === cat.id.toLowerCase();
            return (
              <button
                key={cat.id || 'all'}
                onClick={() => onSelectCategory(cat.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-150 ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 scale-105'
                    : 'bg-slate-900/90 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
