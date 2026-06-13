import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, X, Send, Sparkles } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import type { Profile } from '../lib/types';

interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  content: string;
}

const SKILL_RESPONSES: Record<string, string[]> = {
  react: [
    "React is one of the most popular skills on SkillSwap! I'd recommend connecting with Aria Chen or Lena Muller - they both teach React and are highly rated.",
    "For React learning, start with the fundamentals: components, props, state, and hooks. Then move to context API and performance optimization.",
    "Check out the 'React Mastery Workshop' event - it covers hooks, context API, and performance patterns!",
  ],
  python: [
    "Python is in high demand! Priya Sharma teaches Machine Learning with Python, and Ananya Gupta is a Python developer who also teaches Bharatanatyam.",
    "For Python beginners, I recommend starting with data types, loops, and functions. Then explore libraries like pandas and numpy for data science.",
    "The 'Python for Data Science' event is coming up soon - perfect for hands-on learning with real datasets!",
  ],
  guitar: [
    "Marcus Rodriguez is our top guitar teacher with 15 years of experience! Also check out the 'Guitar for Beginners' workshop.",
    "Learning guitar takes patience! Start with basic chords (C, G, D, Am, Em) and practice switching between them smoothly.",
  ],
  cooking: [
    "Sofia Rossi teaches authentic Italian cooking, and Lucas Fernandez specializes in Argentine cuisine. Both are fantastic!",
    "The 'Italian Cooking Masterclass' event is a great way to start - you'll learn pasta carbonara from scratch!",
  ],
  yoga: [
    "Hannah Berg is our top-rated yoga instructor (4.9 rating, 14 completed swaps). She teaches yoga and mindfulness full-time.",
    "The 'Morning Yoga & Mindfulness' event is perfect for beginners. It covers guided flows and meditation techniques.",
  ],
  japanese: [
    "Yuki Tanaka teaches Japanese, calligraphy, and tea ceremony. She has a 4.9 rating! Kai Nakamura also teaches Japanese and origami.",
    "Learning Japanese? Start with Hiragana and Katakana, then move to basic Kanji. The 'Japanese Calligraphy Night' event is also great for cultural immersion!",
  ],
  photography: [
    "Elijah Brooks specializes in portrait and landscape photography. He also teaches Lightroom and Photoshop.",
    "For photography, start by understanding the exposure triangle: aperture, shutter speed, and ISO. Then practice composition rules like the rule of thirds.",
  ],
  uiux: [
    "Lena Muller is a UX researcher who teaches UI/UX Design, User Research, and Figma. She's rated 4.75!",
    "The 'UX Research Methods' workshop covers user interviews, usability testing, and turning insights into design decisions.",
  ],
  spanish: [
    "Tomas Herrera teaches Spanish, salsa dancing, and Mexican cooking - what a combo! Rosa Delgado teaches Flamenco and Spanish guitar.",
    "Spanish is one of the most requested languages on SkillSwap. Start with basic greetings and verb conjugations (present tense).",
  ],
  french: [
    "Camille Dubois teaches French, literature, and watercolor painting. Gabriel Martin is a French pastry chef and wine sommelier!",
    "The 'Italian Cooking Masterclass' by Sofia Rossi pairs well with French culinary arts - consider learning both cuisines!",
  ],
  dance: [
    "Jamal Washington teaches hip-hop dance and fitness, Tomas Herrera teaches salsa, and Rosa Delgado teaches flamenco!",
    "The 'Hip-Hop Dance Basics' event welcomes all skill levels - you'll learn foundational moves and build a short routine!",
  ],
};

const GENERAL_RESPONSES: Record<string, string> = {
  'how does skillswap work': 'SkillSwap is simple! 1) Create your profile and list skills you teach and want to learn. 2) Our AI matchmaking engine finds people whose skills complement yours. 3) Connect, chat, and swap knowledge! You earn badges and build your reputation along the way.',
  'how to find matches': 'Go to the Matches page to see AI-calculated match scores. Two-way matches (where both people teach what the other wants) score 75-99%. One-way matches score 40-74%. Higher scores mean better skill exchanges!',
  'how to edit profile': 'Navigate to your Profile page and click the Edit button. You can update your bio, add/remove skills, change your availability, location, and even your profile picture URL. All changes auto-save to the database.',
  'what events are available': 'Check the Events page for community workshops! We have events for React, Python, Guitar, Japanese Calligraphy, Italian Cooking, Yoga, Hip-Hop Dance, UX Research, Jazz Piano, and Improv Comedy. Click "Join Session" to RSVP!',
  'how to earn badges': 'Badges unlock automatically based on your activity! "First Swap" - complete 1 swap. "Knowledge Guru" - teach 3+ skills. "Eager Learner" - learn 3+ skills. "Top Rated" - maintain 4.5+ rating. "Skill Master" - complete 5 swaps. "Social Butterfly" - complete 10 swaps. Check the Badges page to track your progress!',
  'how to chat': 'Click "Connect" on any profile or match card to open a direct chat with that person. You can also go to the Chat page and select a conversation from the sidebar. Messages are delivered in real-time!',
  'what skills are popular': 'The most popular skills on SkillSwap right now include React, Python, Guitar, Cooking, Yoga, Japanese, Photography, and UI/UX Design. Check the Analytics page for real-time trending skills!',
};

function getBotResponse(userMessage: string, userProfile: Profile | null, allProfiles: Profile[]): string {
  const lower = userMessage.toLowerCase().trim();

  // Check general FAQ responses
  for (const [key, response] of Object.entries(GENERAL_RESPONSES)) {
    if (lower.includes(key) || lower.includes(key.replace(/\?/g, ''))) {
      return response;
    }
  }

  // Check skill-specific responses
  for (const [skillKey, responses] of Object.entries(SKILL_RESPONSES)) {
    if (lower.includes(skillKey)) {
      return responses[Math.floor(Math.random() * responses.length)];
    }
  }

  // Greeting
  if (lower.match(/^(hi|hello|hey|greetings|sup|yo)/)) {
    const name = userProfile?.name || 'there';
    return `Hey ${name}! I'm SkillBot, your AI assistant for SkillSwap. I can help you find skill partners, learn about features, discover events, and more. What would you like to know?`;
  }

  // Match-related questions
  if (lower.includes('match') || lower.includes('partner') || lower.includes('connect')) {
    if (userProfile) {
      const teachSkills = userProfile.skills_to_teach || [];
      const learnSkills = userProfile.skills_to_learn || [];
      if (teachSkills.length === 0 && learnSkills.length === 0) {
        return "It looks like you haven't added skills to your profile yet. Go to your Profile page and add skills you can teach and want to learn - then our AI matchmaking will find your perfect partners!";
      }
      return `You have ${teachSkills.length} skill(s) to teach and ${learnSkills.length} skill(s) to learn. Head to the Matches page to see your AI-calculated match scores! Two-way matches score 75-99% when both people complement each other's skills.`;
    }
    return "To find skill partners, go to the Matches page. Our AI calculates match scores based on how well your teaching skills complement someone's learning goals and vice versa!";
  }

  // Profile questions
  if (lower.includes('profile') || lower.includes('bio') || lower.includes('avatar') || lower.includes('picture')) {
    return "To update your profile, go to the Profile page and click Edit. You can change your bio, skills, availability, location, and profile picture URL. Changes auto-save to the database!";
  }

  // Event questions
  if (lower.includes('event') || lower.includes('workshop') || lower.includes('session') || lower.includes('rsvp')) {
    return "We have 10+ community workshops on the Events page covering React, Python, Guitar, Japanese Calligraphy, Italian Cooking, Yoga, and more. Click 'Join Session' to RSVP - slots are limited!";
  }

  // Badge questions
  if (lower.includes('badge') || lower.includes('reward') || lower.includes('achievement') || lower.includes('unlock')) {
    return "Badges unlock automatically! 'First Swap' at 1 swap, 'Knowledge Guru' for teaching 3+ skills, 'Eager Learner' for learning 3+ skills, 'Top Rated' for 4.5+ rating. Check the Badges page to track your progress!";
  }

  // Analytics
  if (lower.includes('analytics') || lower.includes('stats') || lower.includes('trending') || lower.includes('statistics')) {
    const totalHours = allProfiles.reduce((sum, p) => sum + p.total_hours_swapped, 0);
    const uniqueSkills = new Set(allProfiles.flatMap((p) => [...p.skills_to_teach, ...p.skills_to_learn])).size;
    return `Community stats: ${allProfiles.length} active learners, ${totalHours} hours swapped, ${uniqueSkills} unique skills available. Visit the Analytics page for real-time trending skills and category distribution!`;
  }

  // Thank you
  if (lower.includes('thank') || lower.includes('thanks')) {
    return "You're welcome! Happy skill swapping! Let me know if you need anything else.";
  }

  // Help
  if (lower.includes('help') || lower.includes('what can you do') || lower.includes('features')) {
    return "I can help you with: finding skill partners, understanding match scores, discovering events, learning about badges, updating your profile, exploring trending skills, and more. Just ask! Try questions like 'How does SkillSwap work?' or 'Who teaches React?'";
  }

  // Who teaches X
  const teachMatch = lower.match(/who (teaches|teach|offers|has)\s+(.+?)[\?]?$/);
  if (teachMatch) {
    const skillQuery = teachMatch[2].replace(/[?.!]/g, '').trim();
    const teachers = allProfiles.filter(
      (p) => p.skills_to_teach?.some((s) => s.toLowerCase().includes(skillQuery))
    );
    if (teachers.length > 0) {
      const top3 = teachers.slice(0, 3);
      return `Found ${teachers.length} member(s) teaching ${skillQuery}: ${top3.map((t) => `${t.name} (Rating: ${t.rating})`).join(', ')}. Go to the Explore page to see all profiles!`;
    }
    return `No members currently teaching "${skillQuery}". Try browsing the Explore page to see all available skills, or be the first to teach it!`;
  }

  // Default fallback
  return "I'm not sure about that, but I can help with: finding skill partners, match scores, events, badges, profile setup, and trending skills. Try asking something like 'Who teaches Python?' or 'How do I earn badges?'";
}

export default function Chatbot() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [userProfile, setUserProfile] = useState<Profile | null>(null);
  const [allProfiles, setAllProfiles] = useState<Profile[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (user) {
        const { data } = await supabase.from('profiles').select('*').eq('user_id', user.id).single();
        if (data) setUserProfile(data);
      }
      const { data } = await supabase.from('profiles').select('*');
      if (data) setAllProfiles(data);
    };
    fetchData();
  }, [user]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    // Simulate thinking delay
    setTimeout(() => {
      const botResponse = getBotResponse(userMsg.content, userProfile, allProfiles);
      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'bot',
        content: botResponse,
      };
      setIsTyping(false);
      setMessages((prev) => [...prev, botMsg]);
    }, 800);
  };

  return (
    <>
      {/* Floating Button */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-violet-600 to-cyan-600 shadow-lg shadow-violet-500/30 flex items-center justify-center text-white hover:shadow-violet-500/50 transition-shadow"
      >
        {isOpen ? <X size={24} /> : <Bot size={24} />}
      </motion.button>

      {/* Chat Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-24 right-6 z-50 w-[380px] max-h-[520px] bg-neutral-950/95 backdrop-blur-xl border border-violet-500/20 rounded-2xl shadow-2xl shadow-violet-500/10 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="p-4 border-b border-neutral-800 bg-gradient-to-r from-violet-500/10 to-cyan-500/10">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-violet-500/30">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm">SkillBot AI</h3>
                  <p className="text-[10px] text-neutral-400">Your SkillSwap assistant</p>
                </div>
                <div className="ml-auto flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shadow shadow-emerald-500/50" />
                  <span className="text-[10px] text-emerald-400">Online</span>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0" style={{ maxHeight: '340px' }}>
              {messages.length === 0 && (
                <div className="text-center py-6">
                  <Bot className="w-10 h-10 text-violet-500/30 mx-auto mb-3" />
                  <p className="text-neutral-400 text-sm mb-3">Hi! I'm SkillBot.</p>
                  <div className="flex flex-wrap gap-1.5 justify-center">
                    {['How does SkillSwap work?', 'Who teaches React?', 'What events are available?', 'How to earn badges?'].map((q) => (
                      <button
                        key={q}
                        onClick={() => {
                          setInput(q);
                          const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', content: q };
                          setMessages((prev) => [...prev, userMsg]);
                          setIsTyping(true);
                          setTimeout(() => {
                            const resp = getBotResponse(q, userProfile, allProfiles);
                            setIsTyping(false);
                            setMessages((prev) => [...prev, { id: (Date.now() + 1).toString(), role: 'bot', content: resp }]);
                          }, 800);
                        }}
                        className="text-[11px] px-2.5 py-1.5 rounded-lg bg-violet-500/10 border border-violet-500/20 text-violet-300 hover:bg-violet-500/20 transition-colors"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-violet-600 text-white rounded-br-md'
                        : 'bg-neutral-800/80 text-neutral-200 rounded-bl-md'
                    }`}
                  >
                    {msg.content}
                  </div>
                </motion.div>
              ))}

              {isTyping && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex justify-start"
                >
                  <div className="bg-neutral-800/80 rounded-2xl rounded-bl-md px-4 py-3 flex gap-1.5">
                    {[0, 1, 2].map((dot) => (
                      <motion.div
                        key={dot}
                        animate={{ y: [0, -5, 0], opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 0.5, repeat: Infinity, delay: dot * 0.12 }}
                        className="w-2 h-2 bg-cyan-400 rounded-full"
                      />
                    ))}
                  </div>
                </motion.div>
              )}

              <div ref={scrollRef} />
            </div>

            {/* Input */}
            <div className="p-3 border-t border-neutral-800">
              <form onSubmit={handleSend} className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask me anything..."
                  className="flex-1 bg-neutral-800/50 border border-neutral-700/50 rounded-xl px-3.5 py-2.5 text-white text-sm placeholder-neutral-500 focus:outline-none focus:border-violet-500/50 transition-colors"
                />
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  type="submit"
                  disabled={!input.trim()}
                  className="px-4 py-2.5 bg-gradient-to-r from-violet-600 to-cyan-600 rounded-xl text-white text-sm font-medium disabled:opacity-40 transition-all flex items-center gap-1.5"
                >
                  <Send size={14} />
                </motion.button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
