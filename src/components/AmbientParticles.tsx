import React, { useMemo } from 'react';
import { motion } from 'framer-motion';

interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  duration: number;
  delay: number;
  color: 'violet' | 'cyan' | 'emerald';
}

const AmbientParticles: React.FC = () => {
  const particles = useMemo<Particle[]>(() => {
    return Array.from({ length: 20 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 4 + 1,
      duration: Math.random() * 20 + 15,
      delay: Math.random() * 5,
      color: ['violet', 'cyan', 'emerald'][Math.floor(Math.random() * 3)] as 'violet' | 'cyan' | 'emerald',
    }));
  }, []);

  const colorClasses = {
    violet: 'bg-neon-violet shadow-lg shadow-neon-violet/50',
    cyan: 'bg-neon-cyan shadow-lg shadow-neon-cyan/50',
    emerald: 'bg-neon-emerald shadow-lg shadow-neon-emerald/50',
  };

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((particle) => (
        <motion.div
          key={particle.id}
          className={`absolute rounded-full ${colorClasses[particle.color]} opacity-20`}
          style={{
            width: particle.size,
            height: particle.size,
            left: `${particle.x}%`,
            top: `${particle.y}%`,
          }}
          animate={{
            y: [0, -20, 0],
            x: [0, 10, -10, 0],
            opacity: [0.1, 0.3, 0.1],
          }}
          transition={{
            duration: particle.duration,
            delay: particle.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
};

export default AmbientParticles;
