import React, { useState } from 'react';
import { Outlet, useLocation, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  Compass,
  Heart,
  MessageSquare,
  Calendar,
  BarChart3,
  User,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import AmbientParticles from './AmbientParticles';
import Chatbot from './Chatbot';
import { useAuth } from '../lib/auth';

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  path: string;
}

const navItems: NavItem[] = [
  { id: 'home', label: 'Home', icon: <Home size={24} />, path: '/' },
  { id: 'explore', label: 'Explore', icon: <Compass size={24} />, path: '/explore' },
  { id: 'matches', label: 'Matches', icon: <Heart size={24} />, path: '/matches' },
  { id: 'chat', label: 'Chat', icon: <MessageSquare size={24} />, path: '/chat' },
  { id: 'events', label: 'Events', icon: <Calendar size={24} />, path: '/events' },
  { id: 'analytics', label: 'Analytics', icon: <BarChart3 size={24} />, path: '/analytics' },
  { id: 'profile', label: 'Profile', icon: <User size={24} />, path: '/profile' },
];

export const Layout: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const { signOut } = useAuth();

  const isNavItemActive = (path: string): boolean => {
    return location.pathname === path;
  };

  const handleNavClick = () => {
    setIsOpen(false);
  };

  return (
    <div className="relative flex h-screen w-screen bg-black overflow-hidden">
      <AmbientParticles />

      {/* Mobile Menu Toggle */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 left-4 z-50 lg:hidden p-2 rounded-lg bg-neutral-900/50 backdrop-blur-md border border-neon-violet/20 hover:border-neon-violet/50 transition-colors"
      >
        {isOpen ? (
          <X size={24} className="text-neon-violet" />
        ) : (
          <Menu size={24} className="text-neon-violet" />
        )}
      </button>

      {/* Sidebar Navigation */}
      <AnimatePresence>
        {(isOpen || window.innerWidth >= 1024) && (
          <motion.aside
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="fixed lg:static inset-y-0 left-0 w-64 z-40 bg-gradient-to-b from-neutral-950/95 to-black/95 backdrop-blur-xl border-r border-neon-violet/10"
          >
            {/* Logo */}
            <div className="p-6 border-b border-neon-violet/10">
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-neon-violet to-neon-cyan flex items-center justify-center glow-neon-violet">
                  <span className="font-bold text-white text-lg">SS</span>
                </div>
                <span className="text-xl font-bold bg-gradient-to-r from-neon-violet via-neon-cyan to-neon-emerald bg-clip-text text-transparent">
                  SkillSwap
                </span>
              </motion.div>
            </div>

            {/* Navigation Items */}
            <nav className="p-4 space-y-2">
              {navItems.map((item, index) => {
                const isActive = isNavItemActive(item.path);

                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * (index + 1) }}
                  >
                    <Link
                      to={item.path}
                      onClick={handleNavClick}
                      className={`flex items-center gap-4 px-4 py-3 rounded-lg transition-all duration-300 relative group ${
                        isActive
                          ? 'bg-neon-violet/20 text-neon-violet border border-neon-violet/50'
                          : 'text-neutral-400 hover:text-neon-violet border border-transparent hover:border-neon-violet/30'
                      }`}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="activeGlow"
                          className="absolute inset-0 rounded-lg bg-neon-violet/10 -z-10 blur-xl"
                          transition={{ duration: 0.3 }}
                        />
                      )}

                      <div className={isActive ? 'glow-neon-violet' : 'group-hover:glow-neon-violet transition-all'}>{item.icon}</div>
                      <span className="font-medium">{item.label}</span>

                      {isActive && (
                        <motion.div
                          layoutId="activeDot"
                          className="absolute right-3 w-2 h-2 rounded-full bg-neon-violet"
                          transition={{ duration: 0.3 }}
                        />
                      )}
                    </Link>
                  </motion.div>
                );
              })}
            </nav>

            {/* Footer Section */}
            <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-neon-violet/10 bg-gradient-to-t from-black/50 to-transparent">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={signOut}
                className="w-full py-2 px-4 rounded-lg bg-gradient-to-r from-neon-violet to-neon-cyan text-white font-semibold text-sm hover:shadow-lg hover:shadow-neon-violet/50 transition-all duration-300 flex items-center justify-center gap-2"
              >
                <LogOut size={16} />
                Sign Out
              </motion.button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Overlay for mobile */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 overflow-auto flex flex-col relative">
        {/* Content Wrapper with animations */}
        <AnimatePresence mode="wait">
          <motion.main
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="flex-1 w-full"
          >
            <Outlet />
          </motion.main>
        </AnimatePresence>
      </div>
      <Chatbot />
    </div>
  );
};

export default Layout;
