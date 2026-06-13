import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Zap,
  Users,
  BookOpen,
  Star,
  TrendingUp,
  Globe,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import type { Profile } from '../lib/types';

export default function HomePage() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);

  useEffect(() => {
    fetchProfiles();
  }, []);

  const fetchProfiles = async () => {
    const { data } = await supabase.from('profiles').select('*').limit(52);
    if (data) setProfiles(data);
  };

  const totalHours = profiles.reduce((sum, p) => sum + p.total_hours_swapped, 0);
  const totalSwaps = profiles.reduce((sum, p) => sum + p.completed_swaps, 0);
  const uniqueSkills = new Set(profiles.flatMap((p) => [...p.skills_to_teach, ...p.skills_to_learn]));

  const featuredProfiles = profiles.slice(0, 6);

  const statCards = [
    { label: 'Hours Swapped', value: totalHours, icon: Zap, color: 'neon-violet' },
    { label: 'Active Learners', value: profiles.length, icon: Users, color: 'neon-cyan' },
    { label: 'Unique Skills', value: uniqueSkills.size, icon: BookOpen, color: 'neon-emerald' },
    { label: 'Connections Made', value: totalSwaps, icon: Globe, color: 'neon-violet' },
  ];

  return (
    <div className="min-h-screen bg-black">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-neon-violet/10 via-neon-cyan/5 to-transparent" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(139,92,246,0.15),transparent_50%)]" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-neon-violet/10 border border-neon-violet/30 text-neon-violet text-sm mb-6"
            >
              <TrendingUp size={14} />
              The Future of Skill Exchange
            </motion.div>

            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold mb-6">
              <span className="text-white">Swap Skills.</span>
              <br />
              <span className="bg-gradient-to-r from-neon-violet via-neon-cyan to-neon-emerald bg-clip-text text-transparent">
                Grow Together.
              </span>
            </h1>

            <p className="text-neutral-400 text-lg sm:text-xl max-w-2xl mx-auto mb-10">
              Connect with people who teach what you want to learn and learn what you want to teach.
              AI-powered matchmaking finds your perfect skill exchange partner.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/explore">
                <motion.button
                  whileHover={{ scale: 1.05, boxShadow: '0 0 40px rgba(139,92,246,0.5)' }}
                  whileTap={{ scale: 0.95 }}
                  className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-neon-violet to-neon-cyan text-white font-semibold text-lg flex items-center gap-2 justify-center"
                >
                  Explore Skills <ArrowRight size={20} />
                </motion.button>
              </Link>
              <Link to="/matches">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-8 py-3.5 rounded-xl border border-neon-violet/30 text-white font-semibold text-lg hover:bg-neon-violet/10 transition-colors flex items-center gap-2 justify-center"
                >
                  <Star size={20} className="text-neon-violet" />
                  Find Matches
                </motion.button>
              </Link>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 mb-16">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + index * 0.1 }}
              className="bg-neutral-900/50 backdrop-blur-md border border-neutral-800 rounded-xl p-6 text-center hover:border-neon-violet/30 transition-all"
            >
              <stat.icon
                size={28}
                className={`text-${stat.color} mx-auto mb-3`}
                style={{
                  filter: `drop-shadow(0 0 8px ${
                    stat.color === 'neon-violet'
                      ? 'rgba(139,92,246,0.6)'
                      : stat.color === 'neon-cyan'
                      ? 'rgba(6,182,212,0.6)'
                      : 'rgba(16,185,129,0.6)'
                  })`,
                }}
              />
              <div className="text-3xl font-bold text-white mb-1">{stat.value}</div>
              <div className="text-neutral-400 text-sm">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Featured Profiles */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-16">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-white">Featured Members</h2>
            <p className="text-neutral-400 mt-1">Top-rated skill swappers in the community</p>
          </div>
          <Link
            to="/explore"
            className="text-neon-violet hover:text-neon-cyan transition-colors flex items-center gap-1 text-sm font-medium"
          >
            View All <ArrowRight size={16} />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {featuredProfiles.map((profile, index) => (
            <motion.div
              key={profile.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 * index }}
              whileHover={{ scale: 1.02 }}
              className="bg-neutral-900/50 backdrop-blur-md border border-neutral-800 rounded-xl p-5 hover:border-neon-violet/30 transition-all"
            >
              <div className="flex items-center gap-4 mb-4">
                <img
                  src={profile.avatar_url}
                  alt={profile.name}
                  className="w-12 h-12 rounded-full object-cover border-2 border-neon-violet/30"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name)}&background=1a1a1a&color=8b5cf6`;
                  }}
                />
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-white truncate">{profile.name}</h3>
                  <div className="flex items-center gap-2 text-sm text-neutral-400">
                    <Star size={12} className="text-yellow-500" />
                    <span>{profile.rating}</span>
                    <span className="text-neutral-600">|</span>
                    <span>{profile.completed_swaps} swaps</span>
                  </div>
                </div>
              </div>

              <p className="text-neutral-400 text-sm mb-3 line-clamp-2">{profile.bio}</p>

              <div className="flex flex-wrap gap-1.5 mb-3">
                {profile.skills_to_teach.slice(0, 3).map((skill) => (
                  <span
                    key={skill}
                    className="px-2 py-0.5 rounded-full text-xs font-medium bg-neon-violet/10 text-neon-violet border border-neon-violet/20"
                  >
                    {skill}
                  </span>
                ))}
                {profile.skills_to_teach.length > 3 && (
                  <span className="px-2 py-0.5 rounded-full text-xs text-neutral-500">
                    +{profile.skills_to_teach.length - 3}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {profile.skills_to_learn.slice(0, 2).map((skill) => (
                  <span
                    key={skill}
                    className="px-2 py-0.5 rounded-full text-xs font-medium bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/20"
                  >
                    Wants: {skill}
                  </span>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* How It Works */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-16">
        <div className="bg-neutral-900/30 backdrop-blur-md border border-neutral-800 rounded-2xl p-8 sm:p-12">
          <h2 className="text-2xl font-bold text-white text-center mb-10">How SkillSwap Works</h2>
          <div className="grid sm:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: 'Create Your Profile',
                desc: 'List the skills you can teach and the ones you want to learn.',
                color: 'neon-violet',
              },
              {
                step: '02',
                title: 'Get AI Matched',
                desc: 'Our algorithm finds the best exchange partners based on complementary skills.',
                color: 'neon-cyan',
              },
              {
                step: '03',
                title: 'Start Swapping',
                desc: 'Connect, chat, and exchange knowledge. Earn badges along the way!',
                color: 'neon-emerald',
              },
            ].map((item, index) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 + index * 0.15 }}
                className="text-center"
              >
                <div
                  className={`inline-flex items-center justify-center w-14 h-14 rounded-xl bg-${item.color}/10 border border-${item.color}/30 text-${item.color} text-xl font-bold mb-4`}
                >
                  {item.step}
                </div>
                <h3 className="text-white font-semibold text-lg mb-2">{item.title}</h3>
                <p className="text-neutral-400 text-sm">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA Section */}
      {!user && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-16">
          <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-neon-violet/20 via-neon-cyan/20 to-neon-emerald/20 border border-neon-violet/20 p-8 sm:p-12 text-center">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(139,92,246,0.1),transparent_70%)]" />
            <div className="relative">
              <h2 className="text-3xl font-bold text-white mb-4">Ready to Start Swapping?</h2>
              <p className="text-neutral-300 mb-8 max-w-lg mx-auto">
                Join our community of lifelong learners. Create your free account and find your perfect skill exchange partner today.
              </p>
              <Link to="/explore">
                <motion.button
                  whileHover={{ scale: 1.05, boxShadow: '0 0 40px rgba(139,92,246,0.5)' }}
                  whileTap={{ scale: 0.95 }}
                  className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-neon-violet to-neon-cyan text-white font-semibold text-lg"
                >
                  Get Started Free
                </motion.button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
