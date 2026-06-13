import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, User, ArrowRight, Loader } from 'lucide-react';
import { useAuth } from '../lib/auth';
import AmbientParticles from './AmbientParticles';

type AuthMode = 'signin' | 'signup';

export const AuthPage: React.FC = () => {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const { signIn, signUp } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      if (mode === 'signin') {
        await signIn(email, password);
      } else {
        await signUp(email, password, fullName);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleMode = () => {
    setMode(mode === 'signin' ? 'signup' : 'signin');
    setError('');
  };

  return (
    <div className="relative flex items-center justify-center min-h-screen w-full bg-black overflow-hidden">
      <AmbientParticles />

      <div className="relative z-10 w-full max-w-md px-6">
        {/* Logo and Title */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-8"
        >
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-neon-violet to-neon-cyan flex items-center justify-center glow-neon-violet">
              <span className="font-bold text-white text-xl">SS</span>
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-neon-violet via-neon-cyan to-neon-emerald bg-clip-text text-transparent">
              SkillSwap
            </span>
          </div>
          <p className="text-neutral-400 text-sm">
            {mode === 'signin'
              ? 'Welcome back to the skill exchange platform'
              : 'Join the community and start swapping skills'}
          </p>
        </motion.div>

        {/* Auth Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="relative rounded-2xl bg-neutral-900/50 backdrop-blur-md border border-neon-violet/20 p-8 shadow-2xl"
        >
          {/* Glow border effect */}
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-neon-violet/20 via-transparent to-neon-cyan/20 opacity-0 group-hover:opacity-100 transition-opacity -z-10 blur-xl" />

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Full Name Input (Sign Up) */}
            {mode === 'signup' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <label className="block text-sm font-medium text-neutral-300 mb-2">
                  Full Name
                </label>
                <div className="relative group">
                  <User className="absolute left-3 top-3 text-neon-violet/50 group-focus-within:text-neon-violet transition-colors" size={20} />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="John Doe"
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-neutral-800/50 border border-neon-violet/20 text-white placeholder-neutral-500 focus:outline-none focus:border-neon-violet focus:ring-1 focus:ring-neon-violet/50 transition-all duration-300"
                    disabled={isLoading}
                  />
                </div>
              </motion.div>
            )}

            {/* Email Input */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: mode === 'signup' ? 0.25 : 0.2 }}
            >
              <label className="block text-sm font-medium text-neutral-300 mb-2">
                Email Address
              </label>
              <div className="relative group">
                <Mail className="absolute left-3 top-3 text-neon-violet/50 group-focus-within:text-neon-violet transition-colors" size={20} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-neutral-800/50 border border-neon-violet/20 text-white placeholder-neutral-500 focus:outline-none focus:border-neon-violet focus:ring-1 focus:ring-neon-violet/50 transition-all duration-300"
                  disabled={isLoading}
                  required
                />
              </div>
            </motion.div>

            {/* Password Input */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: mode === 'signup' ? 0.3 : 0.25 }}
            >
              <label className="block text-sm font-medium text-neutral-300 mb-2">
                Password
              </label>
              <div className="relative group">
                <Lock className="absolute left-3 top-3 text-neon-violet/50 group-focus-within:text-neon-violet transition-colors" size={20} />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-neutral-800/50 border border-neon-violet/20 text-white placeholder-neutral-500 focus:outline-none focus:border-neon-violet focus:ring-1 focus:ring-neon-violet/50 transition-all duration-300"
                  disabled={isLoading}
                  required
                />
              </div>
            </motion.div>

            {/* Error Message */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="p-3 rounded-lg bg-red-500/20 border border-red-500/50 text-red-400 text-sm"
                >
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Submit Button */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              disabled={isLoading}
              type="submit"
              className="w-full mt-6 py-2.5 px-4 rounded-lg bg-gradient-to-r from-neon-violet to-neon-cyan text-white font-semibold flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-neon-violet/50 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader size={20} className="animate-spin" />
                  {mode === 'signin' ? 'Signing In...' : 'Creating Account...'}
                </>
              ) : (
                <>
                  {mode === 'signin' ? 'Sign In' : 'Create Account'}
                  <ArrowRight size={20} />
                </>
              )}
            </motion.button>
          </form>

          {/* Toggle Mode */}
          <div className="mt-6 pt-6 border-t border-neon-violet/10">
            <p className="text-center text-neutral-400 text-sm">
              {mode === 'signin'
                ? "Don't have an account? "
                : 'Already have an account? '}
              <button
                onClick={toggleMode}
                disabled={isLoading}
                className="text-neon-violet hover:text-neon-cyan font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {mode === 'signin' ? 'Sign Up' : 'Sign In'}
              </button>
            </p>
          </div>
        </motion.div>

        {/* Footer Info */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-center text-neutral-500 text-xs mt-6"
        >
          By continuing, you agree to our Terms of Service and Privacy Policy
        </motion.p>
      </div>
    </div>
  );
};

export default AuthPage;
