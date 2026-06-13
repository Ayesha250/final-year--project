import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Trophy,
  Lock,
  Check,
  Handshake,
  Brain,
  BookOpen,
  Star,
  Users,
  Shield,
  Rocket,
  Award,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import type { Profile, Badge } from '../lib/types';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error';
}

// Map icon names to Lucide components
const iconMap: { [key: string]: React.ElementType } = {
  handshake: Handshake,
  brain: Brain,
  'book-open': BookOpen,
  star: Star,
  users: Users,
  shield: Shield,
  rocket: Rocket,
  award: Award,
};

const BadgesPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const [badges, setBadges] = useState<Badge[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [currentUserProfile, setCurrentUserProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [userHasNewBadges, setUserHasNewBadges] = useState(false);

  const addToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now().toString();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(toast => toast.id !== id));
    }, 3000);
  }, []);

  // Get badge icon component
  const getBadgeIcon = (iconName: string): React.ReactNode => {
    const IconComponent = iconMap[iconName] || Trophy;
    return <IconComponent className="w-6 h-6" />;
  };

  // Get progress info for a badge
  const getBadgeProgress = (badge: Badge, profile: Profile, events: any[]): { current: number; needed: number; label: string } => {
    switch (badge.name) {
      case 'First Swap':
        return { current: profile.completed_swaps, needed: 1, label: 'Swaps completed' };
      case 'Knowledge Guru':
        return { current: profile.skills_to_teach.length, needed: 3, label: 'Skills teaching' };
      case 'Eager Learner':
        return { current: profile.skills_to_learn.length, needed: 3, label: 'Skills learning' };
      case 'Top Rated':
        return { current: Math.floor(profile.rating * 10) / 10, needed: 4.5, label: 'Rating' };
      case 'Social Butterfly':
        return { current: profile.completed_swaps, needed: 10, label: 'Swaps completed' };
      case 'Skill Master':
        return { current: profile.completed_swaps, needed: 5, label: 'Swaps completed' };
      case 'Community Hero':
        const hostedEvents = events.filter((e: any) => e.host_id === profile.id).length;
        return { current: hostedEvents, needed: 3, label: 'Events hosted' };
      case 'Early Adopter':
        return { current: 1, needed: 1, label: 'Early joiner' };
      default:
        return { current: 0, needed: 1, label: 'Progress' };
    }
  };

  // Check if badge is earned
  const isBadgeEarned = (badgeName: string): boolean => {
    return currentUserProfile?.earned_badges.includes(badgeName) || false;
  };


  // Get progress percentage
  const getProgressPercentage = (badge: Badge, profile: Profile, events: any[]): number => {
    const { current, needed } = getBadgeProgress(badge, profile, events);
    return Math.min((current / needed) * 100, 100);
  };

  // Fetch data and check for new badges
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        // Fetch current user
        const { data: userData } = await supabase.auth.getUser();
        if (!userData.user) {
          throw new Error('User not authenticated');
        }

        // Fetch current user profile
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
        setProfiles(allProfiles || []);

        // Fetch all badges
        const { data: allBadges, error: badgesError } = await supabase
          .from('badges')
          .select('*');

        if (badgesError) throw badgesError;
        setBadges(allBadges || []);

        // Fetch all events for Community Hero check
        const { data: allEvents, error: eventsError } = await supabase
          .from('events')
          .select('*');

        if (eventsError) throw eventsError;

        // Check for new badge unlocks
        if (userProfile && allBadges && allEvents) {
          const newlyEarned = await checkAndUnlockBadges(userProfile, allBadges, allEvents);
          if (newlyEarned.length > 0) {
            setUserHasNewBadges(true);
          }
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load badges';
        addToast(message, 'error');
      } finally {
        setLoading(false);
      }
    };

    if (!authLoading && user) {
      fetchData();
    }
  }, [user, authLoading, addToast]);

  // Check and unlock badges
  const checkAndUnlockBadges = async (profile: Profile, _allBadges: Badge[], events: any[]): Promise<string[]> => {
    const newlyEarned: string[] = [];

    const badgesToCheck = [
      { name: 'Knowledge Guru', condition: () => profile.skills_to_teach.length >= 3 },
      { name: 'Eager Learner', condition: () => profile.skills_to_learn.length >= 3 },
      { name: 'Top Rated', condition: () => profile.rating >= 4.5 },
      { name: 'First Swap', condition: () => profile.completed_swaps >= 1 },
      { name: 'Skill Master', condition: () => profile.completed_swaps >= 5 },
      { name: 'Social Butterfly', condition: () => profile.completed_swaps >= 10 },
      {
        name: 'Community Hero',
        condition: () => events.filter((e: any) => e.host_id === profile.id).length >= 3,
      },
      { name: 'Early Adopter', condition: () => true },
    ];

    let updated = false;

    for (const badgeCheck of badgesToCheck) {
      if (!profile.earned_badges.includes(badgeCheck.name) && badgeCheck.condition()) {
        newlyEarned.push(badgeCheck.name);
        profile.earned_badges.push(badgeCheck.name);
        updated = true;
      }
    }

    if (updated) {
      // Update profile in Supabase
      const { error } = await supabase
        .from('profiles')
        .update({ earned_badges: profile.earned_badges })
        .eq('id', profile.id);

      if (error) {
        console.error('Failed to update badges:', error);
      } else {
        // Show toast for each new badge
        for (const badge of newlyEarned) {
          addToast(`New Badge Unlocked: ${badge}!`, 'success');
        }
        setCurrentUserProfile(profile);
      }
    }

    return newlyEarned;
  };

  // Get sorted profiles for leaderboard
  const leaderboardProfiles = profiles
    .sort((a, b) => b.earned_badges.length - a.earned_badges.length)
    .slice(0, 10);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
            className="w-12 h-12 border-2 border-violet-500/30 border-t-violet-500 rounded-full mx-auto mb-4"
          />
          <p className="text-white font-medium">Loading badges...</p>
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
          className="mb-12"
        >
          <h1 className="text-4xl font-bold text-white mb-2 flex items-center gap-3">
            <Trophy className="w-10 h-10 text-emerald-400" />
            Gamified Rewards & Badges
          </h1>
          <p className="text-neutral-400">
            Unlock achievements and showcase your skills to the community
          </p>
        </motion.div>

        {/* New Badges Celebration */}
        {userHasNewBadges && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-8 bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 border border-emerald-500/50 rounded-xl p-6 flex items-center gap-4"
          >
            <Sparkles className="w-8 h-8 text-emerald-400 flex-shrink-0" />
            <div>
              <p className="text-emerald-300 font-semibold">You've unlocked new badges!</p>
              <p className="text-emerald-200/70 text-sm">Keep working to unlock more achievements</p>
            </div>
          </motion.div>
        )}

        {/* Section 1: Your Achievements */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-12"
        >
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-emerald-400" />
            Your Achievements
          </h2>

          {currentUserProfile && currentUserProfile.earned_badges.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <AnimatePresence>
                {badges
                  .filter(badge => isBadgeEarned(badge.name))
                  .map((badge, index) => (
                    <motion.div
                      key={badge.id}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      transition={{
                        duration: 0.4,
                        delay: index * 0.1,
                        type: 'spring',
                        stiffness: 200,
                        damping: 20,
                      }}
                      whileHover={{ y: -8, scale: 1.05 }}
                      className="group"
                    >
                      <div className="relative bg-neutral-900/50 backdrop-blur-md border border-emerald-500/30 rounded-xl p-6 h-full flex flex-col hover:border-emerald-500/60 transition-all duration-300">
                        {/* Glow effect */}
                        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/20 to-cyan-500/10 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl" />

                        {/* Content */}
                        <div className="relative">
                          {/* Icon */}
                          <div className="flex justify-center mb-4">
                            <div className="relative">
                              <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-full opacity-50 blur-lg group-hover:opacity-75 transition-opacity" />
                              <div className="relative w-16 h-16 bg-gradient-to-br from-emerald-500/30 to-cyan-500/30 border border-emerald-500/50 rounded-full flex items-center justify-center text-emerald-300">
                                {getBadgeIcon(badge.icon)}
                              </div>
                            </div>
                          </div>

                          {/* Badge name */}
                          <h3 className="text-lg font-bold text-white text-center mb-2">
                            {badge.name}
                          </h3>

                          {/* Description */}
                          <p className="text-sm text-neutral-300 text-center mb-4">
                            {badge.description}
                          </p>

                          {/* Earned indicator */}
                          <div className="flex items-center justify-center gap-2 py-2 bg-emerald-500/20 border border-emerald-500/50 rounded-lg text-emerald-300 font-semibold">
                            <Check className="w-5 h-5" />
                            Earned
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
              </AnimatePresence>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bg-neutral-900/50 backdrop-blur-md border border-neutral-800 rounded-xl p-12 text-center"
            >
              <Lock className="w-16 h-16 text-neutral-600 mx-auto mb-4" />
              <p className="text-white font-medium text-lg mb-2">No badges earned yet</p>
              <p className="text-neutral-400">Complete swaps, teach skills, and build your rating to unlock badges</p>
            </motion.div>
          )}
        </motion.div>

        {/* Section 2: Available Badges */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mb-12"
        >
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-cyan-400" />
            Available Badges
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence>
              {currentUserProfile && badges
                .filter(badge => !isBadgeEarned(badge.name))
                .map((badge, index) => {
                  const progress = getProgressPercentage(badge, currentUserProfile, []);
                  const { current, needed, label } = getBadgeProgress(badge, currentUserProfile, []);

                  return (
                    <motion.div
                      key={badge.id}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      transition={{
                        duration: 0.4,
                        delay: index * 0.05,
                      }}
                      whileHover={{ y: -4 }}
                      className="group"
                    >
                      <div className="relative bg-neutral-900/50 backdrop-blur-md border border-neutral-800 rounded-xl p-6 h-full flex flex-col opacity-60 hover:opacity-100 transition-opacity duration-300">
                        {/* Content */}
                        <div>
                          {/* Icon */}
                          <div className="flex justify-center mb-4">
                            <div className="relative">
                              <div className="absolute inset-0 bg-gradient-to-r from-violet-500 to-cyan-500 rounded-full opacity-20 blur-lg group-hover:opacity-40 transition-opacity" />
                              <div className="relative w-16 h-16 bg-gradient-to-br from-violet-500/20 to-cyan-500/20 border border-neutral-700 rounded-full flex items-center justify-center text-neutral-400">
                                {getBadgeIcon(badge.icon)}
                              </div>
                            </div>
                          </div>

                          {/* Badge name */}
                          <h3 className="text-lg font-bold text-white text-center mb-2">
                            {badge.name}
                          </h3>

                          {/* Description */}
                          <p className="text-sm text-neutral-400 text-center mb-4">
                            {badge.description}
                          </p>

                          {/* Progress */}
                          <div className="mb-4">
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-xs font-semibold text-neutral-400 uppercase">
                                {label}
                              </span>
                              <span className="text-sm font-bold text-cyan-300">
                                {current} / {needed}
                              </span>
                            </div>
                            <div className="w-full bg-neutral-800 rounded-full h-2 overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${progress}%` }}
                                transition={{ duration: 0.5 }}
                                className="h-full bg-gradient-to-r from-violet-500 to-cyan-500"
                              />
                            </div>
                          </div>

                          {/* Locked indicator */}
                          <div className="flex items-center justify-center gap-2 py-2 bg-neutral-800/50 border border-neutral-700 rounded-lg text-neutral-400 font-semibold">
                            <Lock className="w-5 h-5" />
                            Locked
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Section 3: Badge Showcase Leaderboard */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mb-12"
        >
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
            <Award className="w-6 h-6 text-violet-400" />
            Badge Showcase Leaderboard
          </h2>

          <div className="space-y-3">
            <AnimatePresence>
              {leaderboardProfiles.map((profile, index) => {
                const isCurrentUser = profile.id === currentUserProfile?.id;
                const rank = index + 1;

                return (
                  <motion.div
                    key={profile.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{
                      duration: 0.3,
                      delay: index * 0.05,
                    }}
                    className={`bg-neutral-900/50 backdrop-blur-md rounded-xl p-4 border transition-all duration-300 ${
                      isCurrentUser
                        ? 'border-violet-500/60 bg-violet-500/10'
                        : 'border-neutral-800 hover:border-neutral-700'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      {/* Rank */}
                      <div className="text-center w-12 flex-shrink-0">
                        {rank === 1 ? (
                          <div className="text-2xl">🥇</div>
                        ) : rank === 2 ? (
                          <div className="text-2xl">🥈</div>
                        ) : rank === 3 ? (
                          <div className="text-2xl">🥉</div>
                        ) : (
                          <p className="text-lg font-bold text-neutral-400">#{rank}</p>
                        )}
                      </div>

                      {/* Avatar */}
                      <div className="relative w-12 h-12 flex-shrink-0">
                        <div className="absolute inset-0 bg-gradient-to-r from-violet-500 to-cyan-500 rounded-full opacity-30 blur-lg" />
                        <div className="relative w-full h-full bg-gradient-to-br from-violet-500/20 to-cyan-500/20 border border-neutral-700 rounded-full flex items-center justify-center overflow-hidden">
                          {profile.avatar_url ? (
                            <img
                              src={profile.avatar_url}
                              alt={profile.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-violet-400 to-cyan-400 flex items-center justify-center text-white font-bold text-sm">
                              {profile.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Name and badge count */}
                      <div className="flex-1">
                        <p className="text-white font-semibold">
                          {profile.name}
                          {isCurrentUser && (
                            <span className="text-xs font-bold ml-2 bg-violet-500/30 border border-violet-500/50 text-violet-300 px-2 py-1 rounded-full">
                              You
                            </span>
                          )}
                        </p>
                        <p className="text-sm text-neutral-400">
                          {profile.earned_badges.length}{' '}
                          {profile.earned_badges.length === 1 ? 'badge' : 'badges'}
                        </p>
                      </div>

                      {/* Badge icons */}
                      <div className="flex gap-2 flex-shrink-0">
                        {profile.earned_badges.slice(0, 5).map((badgeName, idx) => {
                          const badgeIcon = badges.find(b => b.name === badgeName)?.icon;
                          return (
                            <motion.div
                              key={`${profile.id}-${idx}`}
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{
                                duration: 0.3,
                                delay: index * 0.05 + idx * 0.05,
                              }}
                              className="relative group"
                            >
                              <div className="absolute inset-0 bg-emerald-500 rounded-lg opacity-0 group-hover:opacity-50 blur transition-opacity" />
                              <div className="relative w-8 h-8 bg-gradient-to-br from-emerald-500/30 to-cyan-500/30 border border-emerald-500/50 rounded-lg flex items-center justify-center text-emerald-300 text-xs">
                                {badgeIcon ? getBadgeIcon(badgeIcon) : <Trophy className="w-4 h-4" />}
                              </div>
                            </motion.div>
                          );
                        })}
                        {profile.earned_badges.length > 5 && (
                          <div className="text-xs font-bold text-neutral-400 px-2 py-1 bg-neutral-800 rounded-lg">
                            +{profile.earned_badges.length - 5}
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </motion.div>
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

export default BadgesPage;
