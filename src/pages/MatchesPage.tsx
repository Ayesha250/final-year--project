import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin,
  Star,
  MessageSquare,
  Zap,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import type { Profile } from '../lib/types';

interface MatchResult {
  profile: Profile;
  score: number;
  matchType: 'two-way' | 'one-way';
  overlappingTeachSkills: string[];
  overlappingLearnSkills: string[];
}

const MatchesPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMatchesData = async () => {
      if (!user) return;

      try {
        setLoading(true);
        setError(null);

        // Fetch current user's profile
        const { data: userProfile, error: userProfileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', user.id)
          .single();

        if (userProfileError) {
          if (userProfileError.code === 'PGRST116') {
            setError('Please create your profile first on the Profile page');
            setLoading(false);
            return;
          }
          throw userProfileError;
        }

        // Fetch all profiles
        const { data: allProfiles, error: allProfilesError } = await supabase
          .from('profiles')
          .select('*');

        if (allProfilesError) throw allProfilesError;

        if (!allProfiles) {
          setMatches([]);
          setLoading(false);
          return;
        }

        // Calculate matches
        const calculatedMatches: MatchResult[] = [];

        for (const otherProfile of allProfiles) {
          // Skip self
          if (otherProfile.user_id === user.id) continue;

          // Calculate match scores
          const teachMatchCount = (userProfile.skills_to_teach || []).filter(
            (skill: string) =>
              (otherProfile.skills_to_learn || []).includes(skill)
          ).length;

          const learnMatchCount = (userProfile.skills_to_learn || []).filter(
            (skill: string) =>
              (otherProfile.skills_to_teach || []).includes(skill)
          ).length;

          let score = 0;
          let matchType: 'two-way' | 'one-way' = 'one-way';

          if (teachMatchCount > 0 && learnMatchCount > 0) {
            matchType = 'two-way';
            score = Math.min(75 + min(teachMatchCount, learnMatchCount) * 10, 99);
          } else if (teachMatchCount > 0 || learnMatchCount > 0) {
            matchType = 'one-way';
            score = Math.min(40 + max(teachMatchCount, learnMatchCount) * 15, 74);
          }

          // Skip zero scores
          if (score === 0) continue;

          // Get overlapping skills
          const overlappingTeachSkills = (userProfile.skills_to_teach || []).filter(
            (skill: string) =>
              (otherProfile.skills_to_learn || []).includes(skill)
          );

          const overlappingLearnSkills = (userProfile.skills_to_learn || []).filter(
            (skill: string) =>
              (otherProfile.skills_to_teach || []).includes(skill)
          );

          calculatedMatches.push({
            profile: otherProfile,
            score,
            matchType,
            overlappingTeachSkills,
            overlappingLearnSkills,
          });
        }

        // Sort by score descending
        calculatedMatches.sort((a, b) => b.score - a.score);

        setMatches(calculatedMatches);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load matches';
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    if (!authLoading) {
      fetchMatchesData();
    }
  }, [user, authLoading]);

  const getScoreBadgeColor = (score: number): string => {
    if (score >= 90) return 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300';
    if (score >= 70) return 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300';
    return 'bg-violet-500/20 border-violet-500/50 text-violet-300';
  };

  const getScoreBadgeShadow = (score: number): string => {
    if (score >= 90) return 'shadow-lg shadow-emerald-500/30';
    if (score >= 70) return 'shadow-lg shadow-cyan-500/30';
    return 'shadow-lg shadow-violet-500/30';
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
          <p className="text-white font-medium">Refreshing matches...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-black py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-neutral-900/50 backdrop-blur-md border border-red-500/30 rounded-xl p-8 text-center"
          >
            <p className="text-red-300 font-medium mb-2">{error}</p>
            <p className="text-neutral-400 text-sm">
              Go to your Profile page to set up your skills first.
            </p>
          </motion.div>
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
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-4xl font-bold text-white flex items-center gap-3">
              <Zap className="w-8 h-8 text-violet-400" />
              AI Matchmaking
            </h1>
          </div>
          <p className="text-neutral-400">
            {matches.length} perfect
            {matches.length === 1 ? ' match' : ' matches'} found
          </p>
        </motion.div>

        {matches.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-neutral-900/50 backdrop-blur-md border border-neutral-800 rounded-xl p-12 text-center"
          >
            <Users className="w-16 h-16 text-neutral-600 mx-auto mb-4" />
            <p className="text-white font-medium text-lg mb-2">No matches yet</p>
            <p className="text-neutral-400">
              Update your profile with skills to find perfect matches!
            </p>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence>
              {matches.map((match, index) => (
                <motion.div
                  key={match.profile.id}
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
                    {/* Avatar with glow */}
                    <div className="relative w-20 h-20 mb-4">
                      <div className="absolute inset-0 bg-gradient-to-r from-violet-500 to-cyan-500 rounded-full opacity-0 group-hover:opacity-75 blur-lg transition-opacity duration-300" />
                      <div className="relative w-full h-full bg-gradient-to-br from-violet-500/20 to-cyan-500/20 border-2 border-violet-500/50 rounded-full flex items-center justify-center overflow-hidden">
                        {match.profile.avatar_url ? (
                          <img
                            src={match.profile.avatar_url}
                            alt={match.profile.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-violet-400 to-cyan-400 flex items-center justify-center text-white font-bold text-lg">
                            {match.profile.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Name and location */}
                    <h3 className="text-xl font-bold text-white mb-1">
                      {match.profile.name}
                    </h3>
                    <div className="flex items-center gap-1 text-neutral-400 text-sm mb-4">
                      <MapPin className="w-4 h-4 text-cyan-400" />
                      {match.profile.location || 'Location not set'}
                    </div>

                    {/* Match badges */}
                    <div className="flex gap-2 mb-4 flex-wrap">
                      <motion.div
                        whileHover={{ scale: 1.05 }}
                        className={`border rounded-full px-3 py-1 text-xs font-semibold flex items-center gap-1 ${getScoreBadgeColor(
                          match.score
                        )} ${getScoreBadgeShadow(match.score)}`}
                      >
                        <motion.span
                          animate={{ opacity: [0.7, 1] }}
                          transition={{ duration: 2, repeat: Infinity }}
                        >
                          {match.score}%
                        </motion.span>
                      </motion.div>

                      <div
                        className={`border rounded-full px-3 py-1 text-xs font-semibold ${
                          match.matchType === 'two-way'
                            ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                            : 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                        }`}
                      >
                        {match.matchType === 'two-way'
                          ? 'Two-Way Match'
                          : 'One-Way Match'}
                      </div>
                    </div>

                    {/* Skills they teach */}
                    {match.profile.skills_to_teach &&
                      match.profile.skills_to_teach.length > 0 && (
                        <div className="mb-4">
                          <p className="text-xs font-semibold text-neutral-400 mb-2 uppercase tracking-wide">
                            Teaches
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {match.profile.skills_to_teach.map((skill) => {
                              const isOverlapping =
                                match.overlappingLearnSkills.includes(skill);
                              return (
                                <motion.span
                                  key={skill}
                                  whileHover={{ scale: 1.05 }}
                                  className={`text-xs font-medium rounded-full px-3 py-1 border transition-all ${
                                    isOverlapping
                                      ? 'bg-emerald-500/30 border-emerald-500 text-emerald-200 shadow-lg shadow-emerald-500/30'
                                      : 'bg-violet-500/20 border-violet-500/50 text-violet-300'
                                  }`}
                                >
                                  {skill}
                                </motion.span>
                              );
                            })}
                          </div>
                        </div>
                      )}

                    {/* Skills they want to learn */}
                    {match.profile.skills_to_learn &&
                      match.profile.skills_to_learn.length > 0 && (
                        <div className="mb-4">
                          <p className="text-xs font-semibold text-neutral-400 mb-2 uppercase tracking-wide">
                            Wants to Learn
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {match.profile.skills_to_learn.map((skill) => {
                              const isOverlapping =
                                match.overlappingTeachSkills.includes(skill);
                              return (
                                <motion.span
                                  key={skill}
                                  whileHover={{ scale: 1.05 }}
                                  className={`text-xs font-medium rounded-full px-3 py-1 border transition-all ${
                                    isOverlapping
                                      ? 'bg-emerald-500/30 border-emerald-500 text-emerald-200 shadow-lg shadow-emerald-500/30'
                                      : 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                                  }`}
                                >
                                  {skill}
                                </motion.span>
                              );
                            })}
                          </div>
                        </div>
                      )}

                    {/* Stats */}
                    <div className="flex items-center gap-4 my-4 text-sm text-neutral-400 flex-wrap">
                      {match.profile.rating > 0 && (
                        <div className="flex items-center gap-1">
                          <Star className="w-4 h-4 fill-cyan-400 text-cyan-400" />
                          <span>{match.profile.rating.toFixed(1)}</span>
                        </div>
                      )}
                      <div className="text-xs bg-neutral-800/50 px-2 py-1 rounded">
                        {match.profile.availability}
                      </div>
                    </div>

                    {/* Connect button */}
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => navigate(`/chat/${match.profile.id}`)}
                      className="mt-auto bg-gradient-to-r from-violet-500/20 to-cyan-500/20 border border-gradient-to-r from-violet-500/50 to-cyan-500/50 hover:from-violet-500/40 hover:to-cyan-500/40 rounded-lg p-3 text-white font-semibold flex items-center justify-center gap-2 transition-all duration-300"
                    >
                      <MessageSquare className="w-4 h-4" />
                      Connect
                    </motion.button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
};

function min(a: number, b: number): number {
  return a < b ? a : b;
}

function max(a: number, b: number): number {
  return a > b ? a : b;
}

export default MatchesPage;
