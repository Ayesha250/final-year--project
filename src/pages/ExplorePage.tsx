import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  MapPin,
  Star,
  ChevronDown,
  X,
  Filter,
  MessageSquare,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import type { Profile } from '../lib/types';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error';
}

const SKILL_CATEGORIES = {
  Programming: [
    'React',
    'TypeScript',
    'Python',
    'JavaScript',
    'Node.js',
    'Web Development',
    'CSS',
    'React Native',
    'Mobile Development',
    'Blockchain',
    'Solidity',
    'DeFi',
    'Cybersecurity',
    'Ethical Hacking',
    'Linux',
    'Docker',
    'AWS',
    'Go (Board Game)',
    'Data Science',
    'Machine Learning',
    'Data Visualization',
    'Algebra',
    'Mathematics',
  ],
  Languages: [
    'Japanese',
    'French',
    'Spanish',
    'Mandarin',
    'Korean',
    'Swedish',
    'Portuguese',
    'Hindi',
    'Urdu',
    'Russian',
    'German',
    'Arabic',
    'Farsi',
    'Croatian',
    'Yoruba',
    'Italian',
    'Swahili',
  ],
  Music: [
    'Guitar',
    'Piano',
    'Drumming',
    'Music Theory',
    'Music Composition',
    'Jazz Theory',
    'Music Production',
    'DJing',
    'Afrobeat',
    'Songwriting',
  ],
  Art: [
    'Photography',
    'Calligraphy',
    'Watercolor Painting',
    'Chinese Painting',
    'Mosaic Art',
    'Ikebana',
    'Botanical Illustration',
    'Animation',
    'Motion Graphics',
    'After Effects',
    'Persian Miniature Painting',
    'Mehndi Art',
    'Arabic Calligraphy',
    'Henna Art',
    'Ceramics',
    'Floral Design',
    'Interior Design',
    'Origami',
    'Woodworking',
    'Furniture Making',
    'Graphic Design',
  ],
  Cooking: [
    'Cooking',
    'Italian Cuisine',
    'Mexican Cooking',
    'Scandinavian Cooking',
    'Brazilian Cuisine',
    'Argentine Cooking',
    'Mediterranean Cooking',
    'French Pastry',
    'Korean Cooking',
  ],
  Fitness: [
    'Yoga',
    'Fitness Training',
    'Hip-Hop Dance',
    'Salsa Dancing',
    'Tango',
    'Flamenco',
    'Brazilian Jiu-Jitsu',
    'Capoeira',
    'TaeKwonDo',
    'Bharatanatyam',
    'Figure Skating',
    'Rock Climbing',
    'Cross-Country Skiing',
    'Nordic Skiing',
    'Soccer Coaching',
    'Table Tennis',
    'Ultimate Frisbee',
    'Wilderness Survival',
  ],
  Design: [
    'UI/UX Design',
    'Web Design',
    'Figma',
    'Color Theory',
    'Feng Shui',
  ],
  Other: [],
};

const ExplorePage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [allProfiles, setAllProfiles] = useState<Profile[]>([]);
  const [filteredProfiles, setFilteredProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const searchDebounceRef = useRef<NodeJS.Timeout | null>(null);

  // Filter state
  const [showFilters, setShowFilters] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedAvailability, setSelectedAvailability] = useState<string>('All');
  const [selectedRating, setSelectedRating] = useState<string>('All');

  // Modal state
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  const [showModal, setShowModal] = useState(false);

  const addToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now().toString();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(toast => toast.id !== id));
    }, 3000);
  }, []);

  // Fetch all profiles
  useEffect(() => {
    const fetchProfiles = async () => {
      try {
        setLoading(true);

        const { data: profiles, error: fetchError } = await supabase
          .from('profiles')
          .select('*');

        if (fetchError) throw fetchError;

        if (profiles) {
          // Filter out current user
          const filtered = profiles.filter(p => p.user_id !== user?.id);
          setAllProfiles(filtered);
          setFilteredProfiles(filtered);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load profiles';
        addToast(message, 'error');
      } finally {
        setLoading(false);
      }
    };

    if (!authLoading && user) {
      fetchProfiles();
    }
  }, [user, authLoading, addToast]);

  // Debounced search
  useEffect(() => {
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }

    searchDebounceRef.current = setTimeout(() => {
      applyFilters();
    }, 300);

    return () => {
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current);
      }
    };
  }, [searchQuery, selectedCategory, selectedAvailability, selectedRating]);

  const getSkillsForCategory = (category: string): string[] => {
    return SKILL_CATEGORIES[category as keyof typeof SKILL_CATEGORIES] || [];
  };

  const applyFilters = () => {
    let filtered = [...allProfiles];

    // Search filter (name or skill)
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (profile) =>
          profile.name.toLowerCase().includes(query) ||
          (profile.skills_to_teach || []).some((skill) =>
            skill.toLowerCase().includes(query)
          ) ||
          (profile.skills_to_learn || []).some((skill) =>
            skill.toLowerCase().includes(query)
          )
      );
    }

    // Category filter
    if (selectedCategory) {
      const categorySkills = getSkillsForCategory(selectedCategory);
      filtered = filtered.filter(
        (profile) =>
          (profile.skills_to_teach || []).some((skill) =>
            categorySkills.includes(skill)
          ) ||
          (profile.skills_to_learn || []).some((skill) =>
            categorySkills.includes(skill)
          )
      );
    }

    // Availability filter
    if (selectedAvailability !== 'All') {
      filtered = filtered.filter(
        (profile) => profile.availability === selectedAvailability
      );
    }

    // Rating filter
    if (selectedRating !== 'All') {
      const minRating = parseFloat(selectedRating);
      filtered = filtered.filter(
        (profile) => (profile.rating || 0) >= minRating
      );
    }

    setFilteredProfiles(filtered);
  };

  const handleReset = () => {
    setSearchQuery('');
    setSelectedCategory('');
    setSelectedAvailability('All');
    setSelectedRating('All');
    setFilteredProfiles(allProfiles);
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
            className="w-12 h-12 border-2 border-violet-500/30 border-t-violet-500 rounded-full mx-auto mb-4"
          />
          <p className="text-white font-medium">Loading profiles...</p>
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
          <h1 className="text-4xl font-bold text-white mb-2">Explore Skills</h1>
          <p className="text-neutral-400">
            {filteredProfiles.length}
            {filteredProfiles.length === 1 ? ' profile' : ' profiles'} found
          </p>
        </motion.div>

        {/* Search Bar */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-6"
        >
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-neutral-500" />
            <input
              type="text"
              placeholder="Search by name or skill..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-neutral-900/50 backdrop-blur-md border border-neutral-800 rounded-lg pl-12 pr-4 py-3 text-white placeholder-neutral-500 focus:border-violet-500/50 focus:outline-none transition-colors"
            />
          </div>
        </motion.div>

        {/* Filter Toggle */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="mb-6"
        >
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 px-4 py-2 bg-violet-500/20 border border-violet-500/50 rounded-lg text-violet-300 hover:bg-violet-500/30 transition-colors"
          >
            <Filter className="w-4 h-4" />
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
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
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
                    <option value="">All Categories</option>
                    {Object.keys(SKILL_CATEGORIES).map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Availability Filter */}
                <div>
                  <label className="block text-sm font-semibold text-white mb-3">
                    Availability
                  </label>
                  <select
                    value={selectedAvailability}
                    onChange={(e) => setSelectedAvailability(e.target.value)}
                    className="w-full bg-black/50 border border-neutral-700 rounded-lg p-2 text-white text-sm focus:border-cyan-500/50 focus:outline-none transition-colors"
                  >
                    <option value="All">All</option>
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                  </select>
                </div>

                {/* Rating Filter */}
                <div>
                  <label className="block text-sm font-semibold text-white mb-3">
                    Rating
                  </label>
                  <select
                    value={selectedRating}
                    onChange={(e) => setSelectedRating(e.target.value)}
                    className="w-full bg-black/50 border border-neutral-700 rounded-lg p-2 text-white text-sm focus:border-emerald-500/50 focus:outline-none transition-colors"
                  >
                    <option value="All">All</option>
                    <option value="4">4.0+</option>
                    <option value="4.5">4.5+</option>
                    <option value="4.8">4.8+</option>
                  </select>
                </div>

                {/* Reset Button */}
                <div className="flex items-end">
                  <button
                    onClick={handleReset}
                    className="w-full bg-neutral-800/50 hover:bg-neutral-700/50 border border-neutral-700 rounded-lg p-2 text-white text-sm transition-colors font-medium"
                  >
                    Reset Filters
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Profiles Grid */}
        {filteredProfiles.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-neutral-900/50 backdrop-blur-md border border-neutral-800 rounded-xl p-12 text-center"
          >
            <p className="text-white font-medium text-lg mb-2">No profiles found</p>
            <p className="text-neutral-400">
              Try adjusting your filters or search query
            </p>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence>
              {filteredProfiles.map((profile, index) => (
                <motion.div
                  key={profile.id}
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
                    {/* Avatar */}
                    <div className="relative w-16 h-16 mb-4">
                      <div className="absolute inset-0 bg-gradient-to-r from-violet-500 to-cyan-500 rounded-full opacity-0 group-hover:opacity-50 blur-lg transition-opacity duration-300" />
                      <div className="relative w-full h-full bg-gradient-to-br from-violet-500/20 to-cyan-500/20 border-2 border-violet-500/50 rounded-full flex items-center justify-center overflow-hidden">
                        {profile.avatar_url ? (
                          <img
                            src={profile.avatar_url}
                            alt={profile.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-violet-400 to-cyan-400 flex items-center justify-center text-white font-bold">
                            {profile.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Profile info */}
                    <h3 className="text-lg font-bold text-white mb-1">
                      {profile.name}
                    </h3>
                    <div className="flex items-center gap-1 text-neutral-400 text-sm mb-2">
                      <MapPin className="w-4 h-4 text-cyan-400" />
                      {profile.location || 'Location not set'}
                    </div>

                    {/* Rating */}
                    {profile.rating > 0 && (
                      <div className="flex items-center gap-1 mb-3">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${
                              i < Math.floor(profile.rating)
                                ? 'fill-cyan-400 text-cyan-400'
                                : 'text-neutral-700'
                            }`}
                          />
                        ))}
                        <span className="text-cyan-300 text-sm font-semibold ml-1">
                          {profile.rating.toFixed(1)}
                        </span>
                      </div>
                    )}

                    {/* Skills */}
                    {profile.skills_to_teach && profile.skills_to_teach.length > 0 && (
                      <div className="mb-3">
                        <p className="text-xs font-semibold text-neutral-400 mb-2 uppercase tracking-wide">
                          Teaches
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {profile.skills_to_teach.slice(0, 3).map((skill) => (
                            <span
                              key={skill}
                              className="text-xs font-medium rounded-full px-2 py-1 bg-violet-500/20 border border-violet-500/50 text-violet-300"
                            >
                              {skill}
                            </span>
                          ))}
                          {profile.skills_to_teach.length > 3 && (
                            <span className="text-xs font-medium rounded-full px-2 py-1 bg-neutral-800 text-neutral-300">
                              +{profile.skills_to_teach.length - 3}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {profile.skills_to_learn && profile.skills_to_learn.length > 0 && (
                      <div className="mb-3">
                        <p className="text-xs font-semibold text-neutral-400 mb-2 uppercase tracking-wide">
                          Wants to Learn
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {profile.skills_to_learn.slice(0, 3).map((skill) => (
                            <span
                              key={skill}
                              className="text-xs font-medium rounded-full px-2 py-1 bg-cyan-500/20 border border-cyan-500/50 text-cyan-300"
                            >
                              {skill}
                            </span>
                          ))}
                          {profile.skills_to_learn.length > 3 && (
                            <span className="text-xs font-medium rounded-full px-2 py-1 bg-neutral-800 text-neutral-300">
                              +{profile.skills_to_learn.length - 3}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Bio preview */}
                    {profile.bio && (
                      <p className="text-sm text-neutral-400 mb-3 line-clamp-2">
                        {profile.bio}
                      </p>
                    )}

                    {/* Availability badge */}
                    <div className="mb-4">
                      <span className="inline-block text-xs font-medium bg-neutral-800 text-neutral-300 px-3 py-1 rounded-full">
                        {profile.availability}
                      </span>
                    </div>

                    {/* View Profile button */}
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        setSelectedProfile(profile);
                        setShowModal(true);
                      }}
                      className="mt-auto bg-gradient-to-r from-violet-500/20 to-cyan-500/20 border border-gradient-to-r from-violet-500/50 to-cyan-500/50 hover:from-violet-500/40 hover:to-cyan-500/40 rounded-lg p-3 text-white font-semibold text-center transition-all duration-300"
                    >
                      View Profile
                    </motion.button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Profile Modal */}
      <AnimatePresence>
        {showModal && selectedProfile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowModal(false)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-neutral-900/80 backdrop-blur-md border border-neutral-800 rounded-2xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            >
              {/* Close button */}
              <button
                onClick={() => setShowModal(false)}
                className="absolute top-4 right-4 text-neutral-400 hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>

              {/* Avatar and basic info */}
              <div className="mb-6 flex items-start gap-6">
                <div className="relative w-24 h-24 flex-shrink-0">
                  <div className="absolute inset-0 bg-gradient-to-r from-violet-500 to-cyan-500 rounded-full opacity-50 blur-lg" />
                  <div className="relative w-full h-full bg-gradient-to-br from-violet-500/20 to-cyan-500/20 border-2 border-violet-500/50 rounded-full flex items-center justify-center overflow-hidden">
                    {selectedProfile.avatar_url ? (
                      <img
                        src={selectedProfile.avatar_url}
                        alt={selectedProfile.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-violet-400 to-cyan-400 flex items-center justify-center text-white font-bold text-2xl">
                        {selectedProfile.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex-1">
                  <h2 className="text-3xl font-bold text-white mb-2">
                    {selectedProfile.name}
                  </h2>
                  <div className="flex items-center gap-2 text-neutral-400 mb-3">
                    <MapPin className="w-4 h-4 text-cyan-400" />
                    {selectedProfile.location || 'Location not set'}
                  </div>

                  {/* Stats grid */}
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    <div className="bg-neutral-800/50 rounded-lg p-3">
                      <p className="text-neutral-400 text-xs font-semibold mb-1">
                        RATING
                      </p>
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 fill-cyan-400 text-cyan-400" />
                        <span className="text-white font-bold">
                          {(selectedProfile.rating || 0).toFixed(1)}
                        </span>
                      </div>
                    </div>
                    <div className="bg-neutral-800/50 rounded-lg p-3">
                      <p className="text-neutral-400 text-xs font-semibold mb-1">
                        SWAPS
                      </p>
                      <p className="text-white font-bold text-lg">
                        {selectedProfile.completed_swaps || 0}
                      </p>
                    </div>
                    <div className="bg-neutral-800/50 rounded-lg p-3">
                      <p className="text-neutral-400 text-xs font-semibold mb-1">
                        HOURS
                      </p>
                      <p className="text-white font-bold text-lg">
                        {selectedProfile.total_hours_swapped || 0}h
                      </p>
                    </div>
                  </div>

                  <span className="inline-block text-xs font-medium bg-neutral-800 text-neutral-300 px-3 py-1 rounded-full">
                    {selectedProfile.availability}
                  </span>
                </div>
              </div>

              {/* Bio */}
              {selectedProfile.bio && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-white mb-2">About</h3>
                  <p className="text-neutral-300">{selectedProfile.bio}</p>
                </div>
              )}

              {/* Skills to teach */}
              {selectedProfile.skills_to_teach &&
                selectedProfile.skills_to_teach.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold text-white mb-3">
                      Teaching
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedProfile.skills_to_teach.map((skill) => (
                        <span
                          key={skill}
                          className="text-sm font-medium rounded-full px-4 py-2 bg-violet-500/20 border border-violet-500/50 text-violet-300"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

              {/* Skills to learn */}
              {selectedProfile.skills_to_learn &&
                selectedProfile.skills_to_learn.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold text-white mb-3">
                      Learning
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedProfile.skills_to_learn.map((skill) => (
                        <span
                          key={skill}
                          className="text-sm font-medium rounded-full px-4 py-2 bg-cyan-500/20 border border-cyan-500/50 text-cyan-300"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

              {/* Badges */}
              {selectedProfile.earned_badges &&
                selectedProfile.earned_badges.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold text-white mb-3">
                      Badges
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedProfile.earned_badges.map((badge, index) => (
                        <span
                          key={`${badge}-${index}`}
                          className="text-sm font-medium rounded-full px-4 py-2 bg-emerald-500/20 border border-emerald-500/50 text-emerald-300"
                        >
                          {badge}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

              {/* Connect button */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  setShowModal(false);
                  navigate(`/chat/${selectedProfile.id}`);
                }}
                className="w-full bg-gradient-to-r from-violet-500/30 to-cyan-500/30 border border-gradient-to-r from-violet-500/50 to-cyan-500/50 hover:from-violet-500/50 hover:to-cyan-500/50 rounded-lg p-4 text-white font-semibold flex items-center justify-center gap-2 transition-all duration-300"
              >
                <MessageSquare className="w-5 h-5" />
                Connect
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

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

export default ExplorePage;
