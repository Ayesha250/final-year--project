import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  Users,
  ChevronDown,
  CheckCircle,
  Lock,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import type { Profile, Event } from '../lib/types';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error';
}

const EventsPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [profiles, setProfiles] = useState<Map<string, Profile>>(new Map());
  const [currentUserProfile, setCurrentUserProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Filter state
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedAvailability, setSelectedAvailability] = useState<string>('All');
  const [showFilters, setShowFilters] = useState(false);

  // Get unique categories
  const [categories, setCategories] = useState<string[]>(['All']);

  const addToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now().toString();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(toast => toast.id !== id));
    }, 3000);
  }, []);

  // Format event date
  const formatEventDate = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
    } catch {
      return dateString;
    }
  };

  // Get host name
  const getHostName = (hostId: string): string => {
    return profiles.get(hostId)?.name || 'Unknown Host';
  };

  // Get host avatar
  const getHostAvatar = (hostId: string): string | null => {
    return profiles.get(hostId)?.avatar_url || null;
  };

  // Calculate slot percentage
  const getSlotPercentage = (event: Event): number => {
    return (event.current_slots / event.max_slots) * 100;
  };

  // Get slot color
  const getSlotColor = (event: Event): string => {
    const percentage = getSlotPercentage(event);
    if (percentage >= 50) return 'bg-emerald-500';
    if (percentage >= 25) return 'bg-cyan-500';
    return 'bg-red-500';
  };

  // Check if user is registered
  const isUserRegistered = (event: Event): boolean => {
    return currentUserProfile ? event.registered_user_ids.includes(currentUserProfile.id) : false;
  };

  // Check if slots available
  const hasSlotsAvailable = (event: Event): boolean => {
    return event.current_slots < event.max_slots;
  };

  // Fetch data
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        // Fetch current user profile
        const { data: userData } = await supabase.auth.getUser();
        if (!userData.user) {
          throw new Error('User not authenticated');
        }

        const { data: userProfile, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', userData.user.id)
          .single();

        if (profileError) throw profileError;
        setCurrentUserProfile(userProfile);

        // Fetch all profiles
        const { data: allProfiles, error: profilesError } = await supabase
          .from('profiles')
          .select('*');

        if (profilesError) throw profilesError;

        const profileMap = new Map<string, Profile>();
        allProfiles?.forEach(profile => {
          profileMap.set(profile.id, profile);
        });
        setProfiles(profileMap);

        // Fetch all events
        const { data: allEvents, error: eventsError } = await supabase
          .from('events')
          .select('*')
          .order('event_date', { ascending: true });

        if (eventsError) throw eventsError;

        setEvents(allEvents || []);

        // Extract unique categories
        if (allEvents) {
          const uniqueCategories = ['All', ...new Set(allEvents.map(e => e.skill_category))];
          setCategories(uniqueCategories);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load events';
        addToast(message, 'error');
      } finally {
        setLoading(false);
      }
    };

    if (!authLoading && user) {
      fetchData();
    }
  }, [user, authLoading, addToast]);

  // Handle RSVP
  const handleRSVP = async (event: Event) => {
    if (!currentUserProfile) return;

    try {
      // Check if user is already registered
      if (isUserRegistered(event)) {
        addToast('You are already registered for this event', 'error');
        return;
      }

      // Check if slots available
      if (!hasSlotsAvailable(event)) {
        addToast('No slots available for this event', 'error');
        return;
      }

      // Optimistic update
      const updatedEvents = events.map(e => {
        if (e.id === event.id) {
          return {
            ...e,
            current_slots: e.current_slots + 1,
            registered_user_ids: [...e.registered_user_ids, currentUserProfile.id],
          };
        }
        return e;
      });
      setEvents(updatedEvents);

      // Update Supabase
      const { error } = await supabase
        .from('events')
        .update({
          current_slots: event.current_slots + 1,
          registered_user_ids: [...event.registered_user_ids, currentUserProfile.id],
        })
        .eq('id', event.id);

      if (error) {
        // Revert optimistic update
        setEvents(events);
        throw error;
      }

      addToast('Successfully registered for the event!', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to register';
      addToast(message, 'error');
    }
  };

  // Filter events
  const filteredEvents = events.filter(event => {
    let match = true;

    if (selectedCategory !== 'All') {
      match = match && event.skill_category === selectedCategory;
    }

    if (selectedAvailability !== 'All') {
      const eventDate = new Date(event.event_date);
      const today = new Date();
      const thisWeekEnd = new Date();
      thisWeekEnd.setDate(today.getDate() + 7);

      if (selectedAvailability === 'Upcoming') {
        match = match && eventDate > today;
      } else if (selectedAvailability === 'This Week') {
        match = match && eventDate > today && eventDate <= thisWeekEnd;
      }
    }

    return match;
  });

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
            className="w-12 h-12 border-2 border-violet-500/30 border-t-violet-500 rounded-full mx-auto mb-4"
          />
          <p className="text-white font-medium">Loading events...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold text-white mb-2 flex items-center gap-3">
            <Calendar className="w-10 h-10 text-cyan-400" />
            Community Workshops & Events
          </h1>
          <p className="text-neutral-400">
            {filteredEvents.length}
            {filteredEvents.length === 1 ? ' event' : ' events'} found
          </p>
        </motion.div>

        {/* Filter Section */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-6"
        >
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 px-4 py-2 bg-violet-500/20 border border-violet-500/50 rounded-lg text-violet-300 hover:bg-violet-500/30 transition-colors"
          >
            Filters
            <ChevronDown
              className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`}
            />
          </button>
        </motion.div>

        {/* Filters Panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="mb-6 bg-neutral-900/50 backdrop-blur-md border border-neutral-800 rounded-xl p-6 overflow-hidden"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Skill Category Filter */}
                <div>
                  <label className="block text-sm font-semibold text-white mb-3">
                    Skill Category
                  </label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full bg-black/50 border border-neutral-700 rounded-lg p-2 text-white text-sm focus:border-violet-500/50 focus:outline-none transition-colors"
                  >
                    {categories.map(category => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Availability Filter */}
                <div>
                  <label className="block text-sm font-semibold text-white mb-3">
                    Time Frame
                  </label>
                  <select
                    value={selectedAvailability}
                    onChange={(e) => setSelectedAvailability(e.target.value)}
                    className="w-full bg-black/50 border border-neutral-700 rounded-lg p-2 text-white text-sm focus:border-cyan-500/50 focus:outline-none transition-colors"
                  >
                    <option value="All">All Events</option>
                    <option value="Upcoming">Upcoming</option>
                    <option value="This Week">This Week</option>
                  </select>
                </div>

                {/* Reset Button */}
                <div className="flex items-end">
                  <button
                    onClick={() => {
                      setSelectedCategory('All');
                      setSelectedAvailability('All');
                    }}
                    className="w-full bg-neutral-800/50 hover:bg-neutral-700/50 border border-neutral-700 rounded-lg p-2 text-white text-sm transition-colors font-medium"
                  >
                    Reset Filters
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Events Grid */}
        {filteredEvents.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-neutral-900/50 backdrop-blur-md border border-neutral-800 rounded-xl p-12 text-center"
          >
            <Calendar className="w-16 h-16 text-neutral-600 mx-auto mb-4" />
            <p className="text-white font-medium text-lg mb-2">No events found</p>
            <p className="text-neutral-400">
              Try adjusting your filters or check back later for new events
            </p>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence>
              {filteredEvents.map((event, index) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  transition={{
                    duration: 0.4,
                    delay: index * 0.05,
                  }}
                  whileHover={{ y: -8 }}
                  className="group"
                >
                  <div className="relative bg-neutral-900/50 backdrop-blur-md border border-neutral-800 rounded-xl p-6 hover:border-violet-500/30 transition-all duration-300 h-full flex flex-col">
                    {/* Header with glow */}
                    <div className="absolute inset-0 bg-gradient-to-br from-violet-500/10 to-cyan-500/10 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl" />

                    <div className="relative">
                      {/* Event Title with Neon Glow */}
                      <h3 className="text-xl font-bold text-white mb-3 relative">
                        <span className="absolute -inset-1 bg-gradient-to-r from-violet-500 to-cyan-500 opacity-0 group-hover:opacity-75 blur transition-opacity rounded" />
                        <span className="relative">{event.title}</span>
                      </h3>

                      {/* Host Info */}
                      <div className="flex items-center gap-3 mb-4">
                        <div className="relative w-12 h-12 flex-shrink-0">
                          <div className="absolute inset-0 bg-gradient-to-r from-violet-500 to-cyan-500 rounded-full opacity-0 group-hover:opacity-50 blur transition-opacity" />
                          <div className="relative w-full h-full bg-gradient-to-br from-violet-500/20 to-cyan-500/20 border border-violet-500/50 rounded-full flex items-center justify-center overflow-hidden">
                            {getHostAvatar(event.host_id) ? (
                              <img
                                src={getHostAvatar(event.host_id)!}
                                alt={getHostName(event.host_id)}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full bg-gradient-to-br from-violet-400 to-cyan-400 flex items-center justify-center text-white font-bold text-sm">
                                {getHostName(event.host_id).charAt(0).toUpperCase()}
                              </div>
                            )}
                          </div>
                        </div>
                        <div>
                          <p className="text-sm text-neutral-400">Hosted by</p>
                          <p className="text-white font-semibold">{getHostName(event.host_id)}</p>
                        </div>
                      </div>

                      {/* Skill Category Badge */}
                      <div className="mb-3">
                        <span className="inline-block text-xs font-bold rounded-full px-3 py-1 bg-violet-500/30 border border-violet-500/50 text-violet-300 uppercase tracking-wide">
                          {event.skill_category}
                        </span>
                      </div>

                      {/* Event Date */}
                      <div className="flex items-center gap-2 text-neutral-400 text-sm mb-3">
                        <Calendar className="w-4 h-4 text-cyan-400" />
                        {formatEventDate(event.event_date)}
                      </div>

                      {/* Description */}
                      <p className="text-neutral-300 text-sm mb-4 line-clamp-2">
                        {event.description}
                      </p>

                      {/* Slots Progress Bar */}
                      <div className="mb-3">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xs font-semibold text-neutral-400 uppercase tracking-wide">
                            Slots Available
                          </span>
                          <span className="text-sm font-bold text-white">
                            {event.max_slots - event.current_slots} / {event.max_slots}
                          </span>
                        </div>
                        <div className="w-full bg-neutral-800 rounded-full h-2 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${getSlotPercentage(event)}%` }}
                            transition={{ duration: 0.5 }}
                            className={`h-full transition-all ${getSlotColor(event)}`}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Action Section */}
                    <div className="mt-auto pt-4 border-t border-neutral-800">
                      {isUserRegistered(event) ? (
                        <div className="flex items-center justify-center gap-2 py-3 bg-emerald-500/20 border border-emerald-500/50 rounded-lg text-emerald-300 font-semibold">
                          <CheckCircle className="w-5 h-5" />
                          Registered
                        </div>
                      ) : !hasSlotsAvailable(event) ? (
                        <div className="flex items-center justify-center gap-2 py-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-300 font-semibold">
                          <Lock className="w-5 h-5" />
                          Event Full
                        </div>
                      ) : (
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleRSVP(event)}
                          className="w-full bg-gradient-to-r from-violet-500/30 to-cyan-500/30 border border-gradient-to-r from-violet-500/50 to-cyan-500/50 hover:from-violet-500/50 hover:to-cyan-500/50 rounded-lg py-3 text-white font-semibold text-center transition-all duration-300 flex items-center justify-center gap-2"
                        >
                          <Users className="w-5 h-5" />
                          Join Session
                        </motion.button>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Toast Notifications */}
      <div className="fixed bottom-8 right-8 space-y-3 pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 20, x: 400 }}
              animate={{ opacity: 1, y: 0, x: 0 }}
              exit={{ opacity: 0, y: 20, x: 400 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              className={`bg-neutral-900/90 backdrop-blur-md border rounded-lg px-6 py-4 flex items-center gap-3 pointer-events-auto ${
                toast.type === 'success'
                  ? 'border-emerald-500/50 text-emerald-300'
                  : 'border-red-500/50 text-red-300'
              }`}
            >
              <div
                className={`w-2 h-2 rounded-full ${
                  toast.type === 'success' ? 'bg-emerald-400' : 'bg-red-400'
                }`}
              />
              {toast.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default EventsPage;
