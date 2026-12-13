import React, { useState } from 'react';
import { Search, MapPin, Filter, RotateCcw, ChevronDown, ChevronUp } from 'lucide-react';
import { SearchFilters } from '../types';

interface EventFiltersProps {
  filters: SearchFilters;
  onChange: (newFilters: SearchFilters) => void;
  onReset: () => void;
  activeCount: number;
}

export const EventFilters: React.FC<EventFiltersProps> = ({
  filters,
  onChange,
  onReset,
  activeCount,
}) => {
  const [expanded, setExpanded] = useState(false);

  const handleInputChange = (field: keyof SearchFilters, value: any) => {
    onChange({
      ...filters,
      [field]: value,
    });
  };

  return (
    <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl mb-8">
      {/* Primary Search Bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        {/* Name Search */}
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search events by title or keyword..."
            value={filters.name || ''}
            onChange={(e) => handleInputChange('name', e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
          />
        </div>

        {/* Venue Search */}
        <div className="md:col-span-4 relative">
          <MapPin className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by venue or location..."
            value={filters.venue || ''}
            onChange={(e) => handleInputChange('venue', e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
          />
        </div>

        {/* Action Toggle buttons */}
        <div className="md:col-span-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className={`flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold border transition ${
              expanded || activeCount > 0
                ? 'bg-indigo-600/10 border-indigo-500/40 text-indigo-300'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Filters {activeCount > 0 ? `(${activeCount})` : ''}</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {activeCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              title="Reset all filters"
              className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 transition"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Advanced Filters Expandable Drawer */}
      {expanded && (
        <div className="mt-4 pt-4 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-in fade-in duration-150">
          {/* Category */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
              Category
            </label>
            <select
              value={filters.category || ''}
              onChange={(e) => handleInputChange('category', e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="">All Categories</option>
              <option value="concert">Concerts</option>
              <option value="conference">Conferences</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </div>

          {/* Price Range */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
              Price Range ($)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                placeholder="Min"
                min="0"
                value={filters.minPrice !== undefined ? filters.minPrice : ''}
                onChange={(e) =>
                  handleInputChange('minPrice', e.target.value ? Number(e.target.value) : undefined)
                }
                className="w-1/2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
              />
              <span className="text-slate-600">-</span>
              <input
                type="number"
                placeholder="Max"
                min="0"
                value={filters.maxPrice !== undefined ? filters.maxPrice : ''}
                onChange={(e) =>
                  handleInputChange('maxPrice', e.target.value ? Number(e.target.value) : undefined)
                }
                className="w-1/2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
              From Date
            </label>
            <input
              type="date"
              value={filters.startDate ? filters.startDate.split('T')[0] : ''}
              onChange={(e) =>
                handleInputChange(
                  'startDate',
                  e.target.value ? new Date(e.target.value).toISOString() : undefined
                )
              }
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
              To Date
            </label>
            <input
              type="date"
              value={filters.endDate ? filters.endDate.split('T')[0] : ''}
              onChange={(e) =>
                handleInputChange(
                  'endDate',
                  e.target.value ? new Date(e.target.value + 'T23:59:59').toISOString() : undefined
                )
              }
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      )}
    </div>
  );
};
