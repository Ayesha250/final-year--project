import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  MapPin,
  Clock,
  Star,
  Award,
  Plus,
  X,
  Save,
  Edit3,
  Camera,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import type { Profile } from '../lib/types';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error';
}

const ProfilePage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Local form state
  const [bio, setBio] = useState('');
  const [skillsToTeach, setSkillsToTeach] = useState<string[]>([]);
  const [skillsToLearn, setSkillsToLearn] = useState<string[]>([]);
  const [newSkillTeach, setNewSkillTeach] = useState('');
  const [newSkillLearn, setNewSkillLearn] = useState('');
  const [availability, setAvailability] = useState<'Full-time' | 'Part-time'>('Part-time');
  const [location, setLocation] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Toast notification handler
  const addToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now().toString();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(toast => toast.id !== id));
    }, 3000);
  }, []);

  // Fetch or create profile
  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;

      try {
        setLoading(true);
        setError(null);

        // Try to fetch existing profile
        const { data: existingProfile, error: fetchError } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', user.id)
          .single();

        if (fetchError && fetchError.code === 'PGRST116') {
          // Profile doesn't exist, create one
          const newProfile: Partial<Profile> = {
            user_id: user.id,
            name: user.email?.split('@')[0] || 'user',
            bio: '',
            avatar_url: undefined,
            skills_to_teach: [],
            skills_to_learn: [],
            availability: 'Part-time',
            location: '',
            rating: 0,
            completed_swaps: 0,
            total_hours_swapped: 0,
            earned_badges: [],
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };

          const { data: createdProfile, error: createError } = await supabase
            .from('profiles')
            .insert([newProfile])
            .select()
            .single();

          if (createError) throw createError;

          setProfile(createdProfile);
          setBio(createdProfile.bio || '');
          setSkillsToTeach(createdProfile.skills_to_teach || []);
          setSkillsToLearn(createdProfile.skills_to_learn || []);
          setAvailability(createdProfile.availability || 'Part-time');
          setLocation(createdProfile.location || '');
          setAvatarUrl(createdProfile.avatar_url || '');
        } else if (fetchError) {
          throw fetchError;
        } else {
          setProfile(existingProfile);
          setBio(existingProfile.bio || '');
          setSkillsToTeach(existingProfile.skills_to_teach || []);
          setSkillsToLearn(existingProfile.skills_to_learn || []);
          setAvailability(existingProfile.availability || 'Part-time');
          setLocation(existingProfile.location || '');
          setAvatarUrl(existingProfile.avatar_url || '');
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load profile';
        setError(message);
        addToast(message, 'error');
      } finally {
        setLoading(false);
      }
    };

    if (!authLoading) {
      fetchProfile();
    }
  }, [user, authLoading, addToast]);

  // Debounced save function
  const saveProfile = useCallback(async () => {
    if (!user || !profile) return;

    try {
      setIsSaving(true);

      const { error } = await supabase
        .from('profiles')
        .upsert(
          {
            user_id: user.id,
            avatar_url: avatarUrl || undefined,
            bio,
            skills_to_teach: skillsToTeach,
            skills_to_learn: skillsToLearn,
            availability,
            location,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        )
        .select()
        .single();

      if (error) throw error;

      addToast('Profile updated!', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save profile';
      addToast(message, 'error');
    } finally {
      setIsSaving(false);
    }
  }, [user, profile, bio, skillsToTeach, skillsToLearn, availability, location, avatarUrl, addToast]);

  // Debounced auto-save
  const handleProfileChange = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      saveProfile();
    }, 500);
  }, [saveProfile]);

  // Update handlers with debounce
  const handleBioChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setBio(e.target.value);
    handleProfileChange();
  };

  const handleAvailabilityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setAvailability(e.target.value as 'Full-time' | 'Part-time');
    handleProfileChange();
  };

  const handleLocationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLocation(e.target.value);
    handleProfileChange();
  };

  const handleAvatarUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAvatarUrl(e.target.value);
    if (profile) {
      profile.avatar_url = e.target.value;
    }
    handleProfileChange();
  };

  // Skill management handlers
  const addSkillToTeach = () => {
    if (newSkillTeach.trim() && !skillsToTeach.includes(newSkillTeach.trim())) {
      const updatedSkills = [...skillsToTeach, newSkillTeach.trim()];
      setSkillsToTeach(updatedSkills);
      setNewSkillTeach('');
      handleProfileChange();
    }
  };

  const removeSkillToTeach = (skill: string) => {
    const updatedSkills = skillsToTeach.filter(s => s !== skill);
    setSkillsToTeach(updatedSkills);
    handleProfileChange();
  };

  const addSkillToLearn = () => {
    if (newSkillLearn.trim() && !skillsToLearn.includes(newSkillLearn.trim())) {
      const updatedSkills = [...skillsToLearn, newSkillLearn.trim()];
      setSkillsToLearn(updatedSkills);
      setNewSkillLearn('');
      handleProfileChange();
    }
  };

  const removeSkillToLearn = (skill: string) => {
    const updatedSkills = skillsToLearn.filter(s => s !== skill);
    setSkillsToLearn(updatedSkills);
    handleProfileChange();
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
          className="w-12 h-12 border-2 border-violet-500/30 border-t-violet-500 rounded-full"
        />
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="bg-neutral-900/50 backdrop-blur-md border border-red-500/30 rounded-xl p-8 max-w-md text-center">
          <p className="text-white mb-4">Error loading profile</p>
          <p className="text-neutral-400 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="bg-neutral-900/50 backdrop-blur-md border border-neutral-800 rounded-xl p-8 max-w-md text-center">
          <p className="text-white">No profile found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between">
            <h1 className="text-4xl font-bold text-white">Profile Management</h1>
            <button
              onClick={() => setIsEditing(!isEditing)}
              className="flex items-center gap-2 px-4 py-2 bg-violet-500/20 border border-violet-500/50 rounded-lg text-violet-300 hover:bg-violet-500/30 transition-colors"
            >
              {isEditing ? <Save className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
              {isEditing ? 'Done' : 'Edit'}
            </button>
          </div>
        </motion.div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Avatar and Stats */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-1"
          >
            {/* Avatar Card */}
            <div className="bg-neutral-900/50 backdrop-blur-md border border-neutral-800 rounded-xl p-6 mb-6 hover:border-violet-500/30 transition-colors">
              <div className="flex flex-col items-center">
                <motion.div
                  className="relative w-32 h-32 mb-4 group cursor-pointer"
                  whileHover={{ scale: 1.05 }}
                  transition={{ type: 'spring', stiffness: 400 }}
                  onClick={() => {
                    if (isEditing) {
                      const urlInput = document.getElementById('avatar-url-input');
                      if (urlInput) urlInput.focus();
                    }
                  }}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-violet-500 to-cyan-500 rounded-full opacity-75 blur-lg" />
                  <div className="relative w-full h-full bg-gradient-to-br from-violet-500/20 to-cyan-500/20 border-2 border-violet-500/50 rounded-full flex items-center justify-center shadow-lg shadow-violet-500/50 overflow-hidden">
                    {avatarUrl || profile.avatar_url ? (
                      <img
                        src={avatarUrl || profile.avatar_url}
                        alt={profile.name}
                        className="w-full h-full rounded-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name)}&background=1a1a1a&color=8b5cf6`;
                        }}
                      />
                    ) : (
                      <User className="w-16 h-16 text-violet-400" />
                    )}
                    {/* Camera overlay on hover when editing */}
                    {isEditing && (
                      <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Camera className="w-8 h-8 text-white" />
                      </div>
                    )}
                  </div>
                </motion.div>

                {/* Avatar URL input when editing */}
                {isEditing && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="w-full mb-3"
                  >
                    <label className="text-xs text-neutral-400 mb-1 block">Photo URL</label>
                    <input
                      id="avatar-url-input"
                      type="url"
                      value={avatarUrl}
                      onChange={handleAvatarUrlChange}
                      placeholder="https://example.com/photo.jpg"
                      className="w-full bg-black/50 border border-neutral-700 rounded-lg p-2.5 text-white text-sm placeholder-neutral-500 focus:border-violet-500/50 focus:outline-none transition-colors"
                    />
                  </motion.div>
                )}

                <h2 className="text-2xl font-bold text-white text-center">
                  {profile.name}
                </h2>
              </div>
            </div>

            {/* Stats Cards */}
            <motion.div
              className="space-y-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.2, staggerChildren: 0.1 }}
            >
              {/* Rating */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-neutral-900/50 backdrop-blur-md border border-cyan-500/30 rounded-xl p-4"
              >
                <div className="flex items-center gap-2 mb-2">
                  <Star className="w-5 h-5 text-cyan-400" />
                  <p className="text-neutral-300 text-sm font-medium">Rating</p>
                </div>
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < Math.floor(profile.rating || 0)
                          ? 'fill-cyan-400 text-cyan-400'
                          : 'text-neutral-700'
                      }`}
                    />
                  ))}
                  <span className="text-white font-semibold ml-2">
                    {(profile.rating || 0).toFixed(1)}
                  </span>
                </div>
              </motion.div>

              {/* Completed Swaps */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
                className="bg-neutral-900/50 backdrop-blur-md border border-emerald-500/30 rounded-xl p-4"
              >
                <div className="flex items-center gap-2 mb-2">
                  <Award className="w-5 h-5 text-emerald-400" />
                  <p className="text-neutral-300 text-sm font-medium">Completed Swaps</p>
                </div>
                <p className="text-3xl font-bold text-emerald-400">
                  {profile.completed_swaps || 0}
                </p>
              </motion.div>

              {/* Total Hours */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-neutral-900/50 backdrop-blur-md border border-violet-500/30 rounded-xl p-4"
              >
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-5 h-5 text-violet-400" />
                  <p className="text-neutral-300 text-sm font-medium">Total Hours</p>
                </div>
                <p className="text-3xl font-bold text-violet-400">
                  {profile.total_hours_swapped || 0}h
                </p>
              </motion.div>
            </motion.div>
          </motion.div>

          {/* Right Column - Editable Content */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-2 space-y-6"
          >
            {/* Bio Section */}
            <div className="bg-neutral-900/50 backdrop-blur-md border border-neutral-800 rounded-xl p-6 hover:border-violet-500/30 transition-colors">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-violet-400" />
                Bio
              </h3>
              <textarea
                value={bio}
                onChange={handleBioChange}
                disabled={!isEditing}
                placeholder="Tell others about yourself..."
                className="w-full bg-black/50 border border-neutral-700 rounded-lg p-3 text-white placeholder-neutral-500 focus:border-violet-500/50 focus:outline-none transition-colors disabled:opacity-60 disabled:cursor-not-allowed resize-none h-24"
              />
              <p className="text-neutral-500 text-xs mt-2">
                {bio.length} / 500 characters
              </p>
            </div>

            {/* Availability and Location */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Availability */}
              <div className="bg-neutral-900/50 backdrop-blur-md border border-neutral-800 rounded-xl p-6 hover:border-cyan-500/30 transition-colors">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-cyan-400" />
                  Availability
                </h3>
                <select
                  value={availability}
                  onChange={handleAvailabilityChange}
                  disabled={!isEditing}
                  className="w-full bg-black/50 border border-neutral-700 rounded-lg p-3 text-white focus:border-cyan-500/50 focus:outline-none transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                </select>
              </div>

              {/* Location */}
              <div className="bg-neutral-900/50 backdrop-blur-md border border-neutral-800 rounded-xl p-6 hover:border-emerald-500/30 transition-colors">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-emerald-400" />
                  Location
                </h3>
                <input
                  type="text"
                  value={location}
                  onChange={handleLocationChange}
                  disabled={!isEditing}
                  placeholder="City, Country"
                  className="w-full bg-black/50 border border-neutral-700 rounded-lg p-3 text-white placeholder-neutral-500 focus:border-emerald-500/50 focus:outline-none transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                />
              </div>
            </div>

            {/* Skills to Teach */}
            <div className="bg-neutral-900/50 backdrop-blur-md border border-violet-500/30 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Award className="w-5 h-5 text-violet-400" />
                Skills to Teach
              </h3>
              <div className="space-y-3">
                {isEditing && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newSkillTeach}
                      onChange={(e) => setNewSkillTeach(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          addSkillToTeach();
                        }
                      }}
                      placeholder="Add a skill..."
                      className="flex-1 bg-black/50 border border-neutral-700 rounded-lg p-2 text-white placeholder-neutral-500 focus:border-violet-500/50 focus:outline-none transition-colors text-sm"
                    />
                    <button
                      onClick={addSkillToTeach}
                      className="bg-violet-500/20 border border-violet-500/50 rounded-lg p-2 text-violet-300 hover:bg-violet-500/30 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <AnimatePresence>
                    {skillsToTeach.map((skill) => (
                      <motion.div
                        key={skill}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      >
                        <div className="bg-gradient-to-r from-violet-500/20 to-violet-500/10 border border-violet-500/50 rounded-full px-4 py-2 flex items-center gap-2 group hover:border-violet-400/75 transition-colors">
                          <span className="text-violet-300 text-sm font-medium">
                            {skill}
                          </span>
                          {isEditing && (
                            <button
                              onClick={() => removeSkillToTeach(skill)}
                              className="text-violet-400 hover:text-violet-300 transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
                {skillsToTeach.length === 0 && (
                  <p className="text-neutral-500 text-sm italic">
                    {isEditing ? 'Add skills you want to teach' : 'No skills added yet'}
                  </p>
                )}
              </div>
            </div>

            {/* Skills to Learn */}
            <div className="bg-neutral-900/50 backdrop-blur-md border border-cyan-500/30 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Plus className="w-5 h-5 text-cyan-400" />
                Skills to Learn
              </h3>
              <div className="space-y-3">
                {isEditing && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newSkillLearn}
                      onChange={(e) => setNewSkillLearn(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          addSkillToLearn();
                        }
                      }}
                      placeholder="Add a skill..."
                      className="flex-1 bg-black/50 border border-neutral-700 rounded-lg p-2 text-white placeholder-neutral-500 focus:border-cyan-500/50 focus:outline-none transition-colors text-sm"
                    />
                    <button
                      onClick={addSkillToLearn}
                      className="bg-cyan-500/20 border border-cyan-500/50 rounded-lg p-2 text-cyan-300 hover:bg-cyan-500/30 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <AnimatePresence>
                    {skillsToLearn.map((skill) => (
                      <motion.div
                        key={skill}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      >
                        <div className="bg-gradient-to-r from-cyan-500/20 to-cyan-500/10 border border-cyan-500/50 rounded-full px-4 py-2 flex items-center gap-2 group hover:border-cyan-400/75 transition-colors">
                          <span className="text-cyan-300 text-sm font-medium">
                            {skill}
                          </span>
                          {isEditing && (
                            <button
                              onClick={() => removeSkillToLearn(skill)}
                              className="text-cyan-400 hover:text-cyan-300 transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
                {skillsToLearn.length === 0 && (
                  <p className="text-neutral-500 text-sm italic">
                    {isEditing ? 'Add skills you want to learn' : 'No skills added yet'}
                  </p>
                )}
              </div>
            </div>

            {/* Earned Badges */}
            {profile.earned_badges && profile.earned_badges.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-neutral-900/50 backdrop-blur-md border border-emerald-500/30 rounded-xl p-6"
              >
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <Award className="w-5 h-5 text-emerald-400" />
                  Earned Badges
                </h3>
                <div className="flex flex-wrap gap-3">
                  {profile.earned_badges.map((badge, index) => (
                    <motion.div
                      key={`${badge}-${index}`}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.95 }}
                      className="bg-gradient-to-r from-emerald-500/20 to-emerald-500/10 border border-emerald-500/50 rounded-full px-4 py-2 cursor-pointer hover:border-emerald-400/75 transition-colors shadow-lg shadow-emerald-500/20"
                    >
                      <span className="text-emerald-300 text-sm font-medium">
                        {badge}
                      </span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </motion.div>
        </div>

        {/* Save Button */}
        {isSaving && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="fixed bottom-8 left-1/2 transform -translate-x-1/2 flex items-center gap-2 bg-neutral-900/90 backdrop-blur-md border border-violet-500/30 rounded-xl px-6 py-3"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              className="w-4 h-4 border-2 border-violet-500/30 border-t-violet-500 rounded-full"
            />
            <span className="text-white text-sm font-medium">Saving changes...</span>
          </motion.div>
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

export default ProfilePage;
