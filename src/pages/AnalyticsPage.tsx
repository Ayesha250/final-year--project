import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  Users,
  Clock,
  Zap,
  AlertCircle,
  Loader,
  BarChart3,
  Grid3x3,
  Activity,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Profile } from '../lib/types';


interface ActivityItem extends Profile {
  timeAgo: string;
}

const SKILL_CATEGORIES: Record<string, string> = {
  // Programming
  JavaScript: 'Programming',
  Python: 'Programming',
  React: 'Programming',
  TypeScript: 'Programming',
  'Web Development': 'Programming',
  'Mobile Development': 'Programming',
  'Java': 'Programming',
  'C++': 'Programming',

  // Languages
  Spanish: 'Languages',
  French: 'Languages',
  German: 'Languages',
  Japanese: 'Languages',
  Mandarin: 'Languages',
  'Italian': 'Languages',
  'Korean': 'Languages',

  // Music
  Guitar: 'Music',
  Piano: 'Music',
  Violin: 'Music',
  Singing: 'Music',
  'Music Production': 'Music',
  'Drums': 'Music',

  // Art
  Painting: 'Art',
  'Digital Art': 'Art',
  Drawing: 'Art',
  Sculpture: 'Art',
  Photography: 'Art',
  'Graphic Design': 'Art',

  // Cooking
  'French Cooking': 'Cooking',
  'Italian Cooking': 'Cooking',
  Baking: 'Cooking',
  'Asian Cuisine': 'Cooking',
  'Pastry Making': 'Cooking',

  // Fitness
  Yoga: 'Fitness',
  'Personal Training': 'Fitness',
  Pilates: 'Fitness',
  'Martial Arts': 'Fitness',
  'Dance': 'Fitness',
  Boxing: 'Fitness',

  // Design
  'UI Design': 'Design',
  'UX Design': 'Design',
  Branding: 'Design',
  'Product Design': 'Design',
};

const CATEGORY_COLORS: Record<string, string> = {
  Programming: 'from-violet-600 to-violet-400',
  Languages: 'from-cyan-600 to-cyan-400',
  Music: 'from-rose-600 to-rose-400',
  Art: 'from-amber-600 to-amber-400',
  Cooking: 'from-orange-600 to-orange-400',
  Fitness: 'from-emerald-600 to-emerald-400',
  Design: 'from-indigo-600 to-indigo-400',
  Other: 'from-gray-600 to-gray-400',
};

export default function AnalyticsPage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch all profiles
  useEffect(() => {
    const fetchProfiles = async () => {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) throw error;
        setProfiles(data || []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to fetch profiles'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProfiles();
  }, []);

  // Calculate stats
  const stats = useMemo(() => {
    const totalHoursSwapped = profiles.reduce(
      (sum, p) => sum + (p.total_hours_swapped || 0),
      0
    );

    const allSkills = profiles.flatMap((p) => p.skills_to_teach || []);
    const uniqueSkills = new Set(allSkills).size;

    const globalConnections = profiles.reduce(
      (sum, p) => sum + (p.completed_swaps || 0),
      0
    );

    return {
      totalHoursSwapped,
      uniqueSkills,
      globalConnections,
    };
  }, [profiles]);

  // Calculate trending skills
  const trendingSkills = useMemo(() => {
    const skillMap: Record<string, number> = {};

    profiles.forEach((profile) => {
      (profile.skills_to_teach || []).forEach((skill) => {
        skillMap[skill] = (skillMap[skill] || 0) + 1;
      });
    });

    return Object.entries(skillMap)
      .map(([skill, count]) => ({ skill, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 15);
  }, [profiles]);

  // Calculate category distribution
  const categoryDistribution = useMemo(() => {
    const categoryMap: Record<string, { skills: Set<string>; profiles: Set<string> }> =
      {};

    Object.keys(SKILL_CATEGORIES).forEach((skill) => {
      const category = SKILL_CATEGORIES[skill];
      if (!categoryMap[category]) {
        categoryMap[category] = { skills: new Set(), profiles: new Set() };
      }
    });

    profiles.forEach((profile) => {
      (profile.skills_to_teach || []).forEach((skill) => {
        const category = SKILL_CATEGORIES[skill] || 'Other';
        if (!categoryMap[category]) {
          categoryMap[category] = { skills: new Set(), profiles: new Set() };
        }
        categoryMap[category].skills.add(skill);
        categoryMap[category].profiles.add(profile.id);
      });
    });

    return Object.entries(categoryMap)
      .map(([name, data]) => ({
        name,
        skillCount: data.skills.size,
        profileCount: data.profiles.size,
        color: CATEGORY_COLORS[name] || CATEGORY_COLORS['Other'],
      }))
      .filter((cat) => cat.skillCount > 0)
      .sort((a, b) => b.profileCount - a.profileCount);
  }, [profiles]);

  // Recent activity
  const recentActivity = useMemo<ActivityItem[]>(() => {
    const now = new Date();
    return profiles.slice(0, 10).map((profile) => {
      const createdAt = new Date(profile.created_at);
      const diffMs = now.getTime() - createdAt.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);
      const diffDays = diffMs / (1000 * 60 * 60 * 24);

      let timeAgo = '';
      if (diffHours < 1) {
        timeAgo = 'just now';
      } else if (diffHours < 24) {
        timeAgo = `${Math.floor(diffHours)}h ago`;
      } else if (diffDays < 30) {
        timeAgo = `${Math.floor(diffDays)}d ago`;
      } else {
        timeAgo = createdAt.toLocaleDateString();
      }

      return { ...profile, timeAgo };
    });
  }, [profiles]);

  const maxSkillCount = Math.max(...trendingSkills.map((s) => s.count), 1);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-black">
        <Loader className="w-8 h-8 text-violet-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white overflow-auto">
      {/* Error Alert */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed top-4 right-4 bg-red-500/10 border border-red-500/50 rounded-lg p-4 flex items-center gap-3 z-50"
        >
          <AlertCircle className="w-5 h-5 text-red-500" />
          <span className="text-sm">{error}</span>
        </motion.div>
      )}

      {/* Header */}
      <div className="border-b border-neutral-800 bg-neutral-900/30 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex items-center gap-3 mb-2">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
            >
              <BarChart3 className="w-8 h-8 text-violet-500" />
            </motion.div>
            <h1 className="text-4xl font-bold">Analytics Dashboard</h1>
          </div>
          <p className="text-neutral-400">
            Real-time insights into the SkillSwap community
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Stats Cards Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {/* Total Hours Swapped */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0 }}
            className="bg-neutral-900/50 backdrop-blur-md border border-neutral-800/50 rounded-xl p-6 hover:border-violet-500/30 transition-all"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-neutral-400 text-sm font-semibold">
                Total Hours Swapped
              </h3>
              <motion.div
                animate={{
                  boxShadow: [
                    '0 0 20px rgba(139, 92, 246, 0)',
                    '0 0 30px rgba(139, 92, 246, 0.5)',
                    '0 0 20px rgba(139, 92, 246, 0)',
                  ],
                }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <Clock className="w-6 h-6 text-violet-500" />
              </motion.div>
            </div>
            <CountUpAnimation
              end={stats.totalHoursSwapped}
              duration={2}
              suffix=" hrs"
            />
            <p className="text-xs text-neutral-500 mt-2">
              Community engagement metric
            </p>
          </motion.div>

          {/* Skills Mastered */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-neutral-900/50 backdrop-blur-md border border-neutral-800/50 rounded-xl p-6 hover:border-cyan-500/30 transition-all"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-neutral-400 text-sm font-semibold">
                Skills Mastered
              </h3>
              <motion.div
                animate={{
                  boxShadow: [
                    '0 0 20px rgba(6, 182, 212, 0)',
                    '0 0 30px rgba(6, 182, 212, 0.5)',
                    '0 0 20px rgba(6, 182, 212, 0)',
                  ],
                }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <Zap className="w-6 h-6 text-cyan-500" />
              </motion.div>
            </div>
            <CountUpAnimation end={stats.uniqueSkills} duration={2} />
            <p className="text-xs text-neutral-500 mt-2">
              Unique skills in the ecosystem
            </p>
          </motion.div>

          {/* Global Connections */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-neutral-900/50 backdrop-blur-md border border-neutral-800/50 rounded-xl p-6 hover:border-emerald-500/30 transition-all"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-neutral-400 text-sm font-semibold">
                Global Connections
              </h3>
              <motion.div
                animate={{
                  boxShadow: [
                    '0 0 20px rgba(16, 185, 129, 0)',
                    '0 0 30px rgba(16, 185, 129, 0.5)',
                    '0 0 20px rgba(16, 185, 129, 0)',
                  ],
                }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <Users className="w-6 h-6 text-emerald-500" />
              </motion.div>
            </div>
            <CountUpAnimation end={stats.globalConnections} duration={2} />
            <p className="text-xs text-neutral-500 mt-2">
              Completed skill swaps
            </p>
          </motion.div>
        </div>

        {/* Trending Skills Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mb-12"
        >
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp className="w-6 h-6 text-violet-500" />
            <h2 className="text-2xl font-bold">Trending Skills</h2>
          </div>

          <div className="bg-neutral-900/50 backdrop-blur-md border border-neutral-800/50 rounded-xl p-8">
            <div className="space-y-6">
              {trendingSkills.map((item, idx) => {
                const percentage = (item.count / maxSkillCount) * 100;
                return (
                  <motion.div
                    key={item.skill}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + idx * 0.05 }}
                    className="flex items-center gap-4"
                  >
                    <span className="text-sm font-semibold text-neutral-300 w-24 flex-shrink-0">
                      {item.skill}
                    </span>

                    <div className="flex-1 relative h-8 bg-neutral-800/50 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${percentage}%` }}
                        transition={{ duration: 0.8, delay: 0.3 + idx * 0.05 }}
                        className="h-full bg-gradient-to-r from-violet-600 to-cyan-600 rounded-full flex items-center justify-end pr-3"
                      >
                        {percentage > 20 && (
                          <span className="text-xs font-bold text-white">
                            {item.count}
                          </span>
                        )}
                      </motion.div>
                      {percentage <= 20 && (
                        <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-xs font-bold text-neutral-400">
                          {item.count}
                        </span>
                      )}
                    </div>

                    <span className="text-sm text-neutral-400 w-12 text-right">
                      {item.count}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* Category Distribution Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mb-12"
        >
          <div className="flex items-center gap-2 mb-6">
            <Grid3x3 className="w-6 h-6 text-cyan-500" />
            <h2 className="text-2xl font-bold">Category Distribution</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {categoryDistribution.map((category, idx) => (
              <motion.div
                key={category.name}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.4 + idx * 0.05 }}
                className={`bg-gradient-to-br ${category.color} bg-opacity-10 border border-current border-opacity-20 rounded-xl p-6 hover:border-opacity-50 transition-all`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold">{category.name}</h3>
                    <p className="text-sm opacity-75 mt-1">
                      {category.skillCount} skills
                    </p>
                  </div>
                  <div className="w-3 h-3 rounded-full bg-current opacity-60" />
                </div>

                <div className="text-3xl font-bold mb-2">
                  {category.profileCount}
                </div>
                <p className="text-xs opacity-70">
                  people offering skills in this category
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Recent Activity Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <div className="flex items-center gap-2 mb-6">
            <Activity className="w-6 h-6 text-emerald-500" />
            <h2 className="text-2xl font-bold">Recent Activity</h2>
          </div>

          <div className="bg-neutral-900/50 backdrop-blur-md border border-neutral-800/50 rounded-xl overflow-hidden">
            <div className="divide-y divide-neutral-800/50">
              {recentActivity.map((item, idx) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + idx * 0.05 }}
                  className="p-4 hover:bg-neutral-800/20 transition-all flex items-center justify-between"
                >
                  <div className="flex items-center gap-4">
                    <img
                      src={item.avatar_url}
                      alt={item.name}
                      className="w-12 h-12 rounded-full object-cover border border-neutral-700/50"
                    />
                    <div>
                      <p className="font-semibold">{item.name}</p>
                      <p className="text-sm text-neutral-400">
                        joined SkillSwap
                      </p>
                    </div>
                  </div>

                  <span className="text-xs text-neutral-500 bg-neutral-800/50 px-3 py-1 rounded-full">
                    {item.timeAgo}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

/**
 * CountUpAnimation Component - Animates numbers from 0 to the target value
 */
function CountUpAnimation({
  end,
  duration = 2,
  suffix = '',
}: {
  end: number;
  duration?: number;
  suffix?: string;
}) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let startTime: number | null = null;

    const animate = (currentTime: number) => {
      if (!startTime) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / (duration * 1000), 1);
      setValue(Math.floor(progress * end));

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);
  }, [end, duration]);

  return (
    <div className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-cyan-400">
      {value.toLocaleString()}{suffix}
    </div>
  );
}
