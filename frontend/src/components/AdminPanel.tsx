import React, { useState, useEffect } from 'react';
import { Event } from '../types';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Shield, Plus, Edit2, Trash2, PlusCircle, Search, RefreshCw, AlertCircle, 
  X, MapPin 
} from 'lucide-react';

interface AdminPanelProps {
  onEventsUpdated: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({ onEventsUpdated }) => {
  const { isAdmin } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modal States
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [addingSeatsEvent, setAddingSeatsEvent] = useState<Event | null>(null);
  const [deleteEventId, setDeleteEventId] = useState<number | null>(null);

  // Form states
  const [formData, setFormData] = useState({
    event_code: '',
    name: '',
    venue: '',
    category: 'concert',
    date_time: '',
    ticket_price: '',
    seats_available: '',
  });

  const [seatsToAdd, setSeatsToAdd] = useState<number>(50);
  const [actionLoading, setActionLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const fetchAllEvents = async () => {
    setLoading(true);
    try {
      const data = await api.getAllEvents();
      setEvents(data);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      fetchAllEvents();
    }
  }, [isAdmin]);

  const handleOpenCreate = () => {
    const defaultDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    defaultDate.setHours(19, 0, 0, 0);

    setFormData({
      event_code: '',
      name: '',
      venue: '',
      category: 'concert',
      date_time: defaultDate.toISOString().slice(0, 16),
      ticket_price: '50',
      seats_available: '100',
    });
    setModalError(null);
    setShowCreateModal(true);
  };

  const handleOpenEdit = (event: Event) => {
    const dt = new Date(event.date_time).toISOString().slice(0, 16);
    setFormData({
      event_code: event.event_code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      date_time: dt,
      ticket_price: event.ticket_price.toString(),
      seats_available: event.seats_available.toString(),
    });
    setEditingEvent(event);
    setModalError(null);
  };

  const handleSaveCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setModalError(null);
    try {
      await api.createEvent({
        event_code: formData.event_code.trim(),
        name: formData.name.trim(),
        venue: formData.venue.trim(),
        category: formData.category,
        date_time: new Date(formData.date_time).toISOString(),
        ticket_price: parseFloat(formData.ticket_price),
        seats_available: parseInt(formData.seats_available, 10),
        total_seats: parseInt(formData.seats_available, 10),
      });
      setShowCreateModal(false);
      await fetchAllEvents();
      onEventsUpdated();
    } catch (err: any) {
      setModalError(err.message || 'Failed to create event');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent) return;
    setActionLoading(true);
    setModalError(null);
    try {
      await api.updateEvent(editingEvent.id, {
        event_code: formData.event_code.trim(),
        name: formData.name.trim(),
        venue: formData.venue.trim(),
        category: formData.category,
        date_time: new Date(formData.date_time).toISOString(),
        ticket_price: parseFloat(formData.ticket_price),
        seats_available: parseInt(formData.seats_available, 10),
      });
      setEditingEvent(null);
      await fetchAllEvents();
      onEventsUpdated();
    } catch (err: any) {
      setModalError(err.message || 'Failed to update event');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddSeatsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingSeatsEvent) return;
    setActionLoading(true);
    setModalError(null);
    try {
      await api.addSeats(addingSeatsEvent.id, seatsToAdd);
      setAddingSeatsEvent(null);
      await fetchAllEvents();
      onEventsUpdated();
    } catch (err: any) {
      setModalError(err.message || 'Failed to add seats');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteEventId) return;
    setActionLoading(true);
    try {
      await api.deleteEvent(deleteEventId);
      setDeleteEventId(null);
      await fetchAllEvents();
      onEventsUpdated();
    } catch (err: any) {
      alert(err.message || 'Failed to delete event');
    } finally {
      setActionLoading(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="p-8 bg-slate-900 border border-slate-800 rounded-3xl">
          <Shield className="w-12 h-12 text-rose-500 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white">Administrator Access Required</h3>
          <p className="text-xs text-slate-400 mt-2 max-w-sm mx-auto">
            You must be logged in as an administrator to create, update, or manage events and venue seat inventories.
          </p>
        </div>
      </div>
    );
  }

  const filteredEvents = events.filter((e) =>
    e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.event_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.venue.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
            <Shield className="w-7 h-7 text-purple-400" /> Event Management Console
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Create new events, edit details, adjust capacity, and manage ticketing inventory.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg shadow-purple-600/30 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Event</span>
          </button>

          <button
            onClick={fetchAllEvents}
            disabled={loading}
            className="p-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-300 transition"
            title="Refresh events"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative mb-6">
        <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Filter inventory by code, event name, or venue..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500 transition"
        />
      </div>

      {/* Events Inventory Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Event Code</th>
                <th className="py-3.5 px-4">Event Name & Venue</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Date & Time</th>
                <th className="py-3.5 px-4">Ticket Price</th>
                <th className="py-3.5 px-4">Seats (Avail/Total)</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredEvents.map((event) => {
                const dt = new Date(event.date_time);
                const isPast = dt.getTime() <= Date.now();
                return (
                  <tr key={event.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-400">
                      {event.event_code}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-white">{event.name}</p>
                      <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-slate-500" /> {event.venue}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-950 border border-slate-800 text-slate-300">
                        {event.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300">
                      <div>{dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                      <div className="text-[10px] text-slate-500">
                        {dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                        {isPast && <span className="ml-1 text-rose-400 font-semibold">(Past)</span>}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-white">
                      ${event.ticket_price.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-white">{event.seats_available}</span>
                      <span className="text-slate-500"> / {event.total_seats || event.seats_available}</span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => {
                            setAddingSeatsEvent(event);
                            setSeatsToAdd(50);
                            setModalError(null);
                          }}
                          title="Add Seats"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-purple-900/40 text-purple-300 hover:text-white transition"
                        >
                          <PlusCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(event)}
                          title="Edit Event"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-indigo-900/40 text-indigo-300 hover:text-white transition"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteEventId(event.id)}
                          title="Delete Event"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/40 text-rose-300 hover:text-white transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {(showCreateModal || editingEvent) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setShowCreateModal(false);
                setEditingEvent(null);
              }}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-2xl font-extrabold text-white mb-2">
              {showCreateModal ? 'Add New Event' : 'Update Event Details'}
            </h3>
            <p className="text-xs text-slate-400 mb-6">
              {showCreateModal
                ? 'Fill in the event parameters to publish to the public catalog.'
                : 'Modify event attributes, schedules, or pricing.'}
            </p>

            {modalError && (
              <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={showCreateModal ? handleSaveCreate : handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Event Code (Unique)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CONC-2026-01"
                    value={formData.event_code}
                    onChange={(e) => setFormData({ ...formData, event_code: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white uppercase placeholder-slate-600 focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
                  >
                    <option value="concert">Concert</option>
                    <option value="conference">Conference</option>
                    <option value="sports">Sports</option>
                    <option value="theatre">Theatre</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Event Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. World Tech Conference 2026"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Venue / Location</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Convention Center, London"
                  value={formData.venue}
                  onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Date & Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={formData.date_time}
                    onChange={(e) => setFormData({ ...formData, date_time: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Price ($)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={formData.ticket_price}
                    onChange={(e) => setFormData({ ...formData, ticket_price: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Seats Available</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formData.seats_available}
                    onChange={(e) => setFormData({ ...formData, seats_available: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setEditingEvent(null);
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-purple-600/30 transition disabled:opacity-50"
                >
                  {actionLoading ? 'Saving...' : showCreateModal ? 'Create Event' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Seats Modal */}
      {addingSeatsEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative">
            <button
              onClick={() => setAddingSeatsEvent(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-purple-500/20 text-purple-400 border border-purple-500/30 flex items-center justify-center mb-4">
              <PlusCircle className="w-6 h-6" />
            </div>

            <h3 className="text-xl font-bold text-white">Add Seats to Event</h3>
            <p className="text-xs text-slate-400 mt-1">
              Increase seat capacity for <strong className="text-white">{addingSeatsEvent.name}</strong>.
            </p>

            <div className="my-4 p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-300">
              Current Available: <strong className="text-white">{addingSeatsEvent.seats_available}</strong> seats
            </div>

            {modalError && (
              <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs rounded-xl">
                {modalError}
              </div>
            )}

            <form onSubmit={handleAddSeatsSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Additional Seats to Add</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={seatsToAdd}
                  onChange={(e) => setSeatsToAdd(parseInt(e.target.value, 10) || 1)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setAddingSeatsEvent(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-purple-600/30 transition disabled:opacity-50"
                >
                  {actionLoading ? 'Adding...' : `Add +${seatsToAdd} Seats`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteEventId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center mb-4">
              <Trash2 className="w-6 h-6" />
            </div>

            <h3 className="text-xl font-bold text-white">Delete Event?</h3>
            <p className="text-xs text-slate-400 mt-2">
              Are you sure you want to delete this event? This action will remove the event and cascade delete associated bookings.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteEventId(null)}
                disabled={actionLoading}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={actionLoading}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-rose-600/30 transition"
              >
                {actionLoading ? 'Deleting...' : 'Yes, Delete Event'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
