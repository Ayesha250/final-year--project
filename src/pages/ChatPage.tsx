import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams } from 'react-router-dom';
import {
  Send,
  MessageCircle,
  User,
  Loader,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import type { Profile, Message } from '../lib/types';

interface ConversationPartner extends Profile {
  isOnline: boolean;
  lastMessage: string;
  lastMessageTime: string;
}

const PARTNER_AUTO_REPLIES = [
  "That sounds great! I'd love to learn more about that.",
  "Interesting! Let's schedule a session this week.",
  "I've been looking for someone to teach me that! When are you available?",
  "That's exactly what I've been wanting to learn! Thanks for reaching out.",
  "Perfect match! I'd love to collaborate on this.",
  "Your skills sound awesome! Let's make it happen.",
];

export default function ChatPage() {
  const { user } = useAuth();
  const { partnerId } = useParams<{ partnerId?: string }>();
  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null);
  const [profiles, setProfiles] = useState<ConversationPartner[]>([]);
  const [selectedPartnerId, setSelectedPartnerId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showTyping, setShowTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fetch current user's profile
  useEffect(() => {
    if (!user) return;
    const fetchProfile = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();
      if (data) setCurrentProfile(data);
      setLoading(false);
    };
    fetchProfile();
  }, [user]);

  // Auto-select partner from URL param
  useEffect(() => {
    if (partnerId && profiles.length > 0) {
      const exists = profiles.some((p) => p.id === partnerId);
      if (exists) setSelectedPartnerId(partnerId);
    }
  }, [partnerId, profiles]);

  // Fetch all other profiles as conversation partners
  useEffect(() => {
    if (!currentProfile) return;
    const fetchPartners = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .neq('id', currentProfile.id);

      if (data) {
        const partners: ConversationPartner[] = data.map((p) => ({
          ...p,
          isOnline: Math.random() > 0.4,
          lastMessage: '',
          lastMessageTime: new Date(Date.now() - Math.random() * 86400000).toISOString(),
        }));
        setProfiles(partners);
      }
      setLoading(false);
    };
    fetchPartners();
  }, [currentProfile]);

  // Fetch messages for selected conversation
  const fetchMessages = useCallback(async () => {
    if (!selectedPartnerId || !currentProfile) return;
    const { data } = await supabase
      .from('messages')
      .select('*')
      .or(`sender_id.eq.${currentProfile.id},sender_id.eq.${selectedPartnerId}`)
      .or(`receiver_id.eq.${currentProfile.id},receiver_id.eq.${selectedPartnerId}`)
      .order('created_at', { ascending: true });

    if (data) {
      // Filter to only messages between these two users
      const filtered = data.filter(
        (m) =>
          (m.sender_id === currentProfile.id && m.receiver_id === selectedPartnerId) ||
          (m.sender_id === selectedPartnerId && m.receiver_id === currentProfile.id)
      );
      setMessages(filtered);
    }
  }, [selectedPartnerId, currentProfile]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  // Subscribe to realtime messages
  useEffect(() => {
    if (!currentProfile) return;

    // Remove previous channel
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }

    const channel = supabase
      .channel('messages-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const newMsg = payload.new as Message;
          // Only add if it involves the current user
          if (newMsg.sender_id === currentProfile.id || newMsg.receiver_id === currentProfile.id) {
            setMessages((prev) => {
              // Avoid duplicates
              if (prev.some((m) => m.id === newMsg.id)) return prev;
              return [...prev, newMsg];
            });
          }
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [currentProfile]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, showTyping]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || !selectedPartnerId || !currentProfile || sending) return;

    const content = messageInput.trim();
    setMessageInput('');
    setSending(true);

    try {
      // Get or create match record
      let matchId: string;
      const { data: existing } = await supabase
        .from('matches')
        .select('id')
        .eq('user_a_id', currentProfile.id)
        .eq('user_b_id', selectedPartnerId)
        .single();

      if (existing) {
        matchId = existing.id;
      } else {
        // Try the reverse
        const { data: existingReverse } = await supabase
          .from('matches')
          .select('id')
          .eq('user_a_id', selectedPartnerId)
          .eq('user_b_id', currentProfile.id)
          .single();

        if (existingReverse) {
          matchId = existingReverse.id;
        } else {
          const { data: newMatch, error: createErr } = await supabase
            .from('matches')
            .insert({
              user_a_id: currentProfile.id,
              user_b_id: selectedPartnerId,
              match_score: 85,
              match_type: 'two-way',
              status: 'active',
            })
            .select('id')
            .single();

          if (createErr) throw createErr;
          matchId = newMatch.id;
        }
      }

      // Insert the message
      const { data: insertedMsg, error: msgErr } = await supabase
        .from('messages')
        .insert({
          match_id: matchId,
          sender_id: currentProfile.id,
          receiver_id: selectedPartnerId,
          content,
          read: false,
        })
        .select()
        .single();

      if (msgErr) throw msgErr;

      // Add to local state immediately (in case realtime is slow)
      if (insertedMsg) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === insertedMsg.id)) return prev;
          return [...prev, insertedMsg];
        });
      }

      // Show typing indicator and schedule auto-reply
      setShowTyping(true);

      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

      typingTimeoutRef.current = setTimeout(async () => {
        const autoReply = PARTNER_AUTO_REPLIES[Math.floor(Math.random() * PARTNER_AUTO_REPLIES.length)];

        const { data: replyMsg } = await supabase
          .from('messages')
          .insert({
            match_id: matchId,
            sender_id: selectedPartnerId,
            receiver_id: currentProfile.id,
            content: autoReply,
            read: false,
          })
          .select()
          .single();

        setShowTyping(false);

        if (replyMsg) {
          setMessages((prev) => {
            if (prev.some((m) => m.id === replyMsg.id)) return prev;
            return [...prev, replyMsg];
          });
        }
      }, 1500);
    } catch (err) {
      console.error('Failed to send message:', err);
      setMessageInput(content); // Restore the message on error
    } finally {
      setSending(false);
    }
  };

  const selectedPartner = profiles.find((p) => p.id === selectedPartnerId);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-black">
        <Loader className="w-8 h-8 text-violet-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-black text-white overflow-hidden">
      {/* Left Sidebar - Conversation List */}
      <div className="w-80 flex-shrink-0 border-r border-neutral-800 bg-neutral-950/50 backdrop-blur-md flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-neutral-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-violet-500/30">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold">Chats</h1>
              <p className="text-xs text-neutral-400">{profiles.length} members</p>
            </div>
          </div>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto">
          {profiles.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center">
              <User className="w-12 h-12 text-neutral-600 mb-3" />
              <p className="text-neutral-500 text-sm">No members to chat with</p>
            </div>
          ) : (
            profiles.map((partner, idx) => (
              <motion.button
                key={partner.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.03 }}
                onClick={() => setSelectedPartnerId(partner.id)}
                className={`w-full p-4 border-b border-neutral-800/50 text-left transition-all duration-200 ${
                  selectedPartnerId === partner.id
                    ? 'bg-violet-500/10 border-l-2 border-l-violet-500'
                    : 'hover:bg-neutral-800/30 border-l-2 border-l-transparent'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="relative flex-shrink-0">
                    <img
                      src={partner.avatar_url}
                      alt={partner.name}
                      className="w-11 h-11 rounded-full object-cover border border-neutral-700"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(partner.name)}&background=1a1a1a&color=8b5cf6`;
                      }}
                    />
                    <div
                      className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-neutral-950 ${
                        partner.isOnline ? 'bg-emerald-500 shadow-lg shadow-emerald-500/50' : 'bg-neutral-600'
                      }`}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">{partner.name}</p>
                    <p className="text-xs text-neutral-500 truncate">
                      {partner.skills_to_teach?.slice(0, 2).join(', ') || 'Skill swapper'}
                    </p>
                  </div>
                </div>
              </motion.button>
            ))
          )}
        </div>
      </div>

      {/* Right Side - Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {selectedPartnerId && selectedPartner ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-neutral-800 bg-neutral-950/30 backdrop-blur-md flex items-center gap-4">
              <img
                src={selectedPartner.avatar_url}
                alt={selectedPartner.name}
                className="w-10 h-10 rounded-full object-cover border border-neutral-700"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedPartner.name)}&background=1a1a1a&color=8b5cf6`;
                }}
              />
              <div>
                <h2 className="font-semibold">{selectedPartner.name}</h2>
                <p className="text-xs text-neutral-400 flex items-center gap-1.5">
                  {selectedPartner.isOnline ? (
                    <>
                      <span className="w-2 h-2 bg-emerald-500 rounded-full shadow shadow-emerald-500/50" />
                      Online
                    </>
                  ) : (
                    'Offline'
                  )}
                </p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 && !showTyping && (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center text-neutral-500">
                    <MessageCircle className="w-10 h-10 mx-auto mb-2 opacity-40" />
                    <p className="text-sm">Start the conversation!</p>
                  </div>
                </div>
              )}

              <AnimatePresence mode="popLayout">
                {messages.map((msg) => {
                  const isMine = msg.sender_id === currentProfile?.id;
                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                      className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[70%] px-4 py-2.5 rounded-2xl ${
                          isMine
                            ? 'bg-gradient-to-br from-violet-600 to-violet-700 text-white shadow-lg shadow-violet-600/20 rounded-br-md'
                            : 'bg-neutral-800 text-neutral-100 rounded-bl-md'
                        }`}
                      >
                        <p className="text-sm break-words leading-relaxed">{msg.content}</p>
                        <p className={`text-[10px] mt-1 ${isMine ? 'text-violet-200/60' : 'text-neutral-500'}`}>
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </motion.div>
                  );
                })}

                {/* Typing indicator */}
                {showTyping && (
                  <motion.div
                    key="typing"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex justify-start"
                  >
                    <div className="bg-neutral-800 rounded-2xl rounded-bl-md px-4 py-3 flex gap-1.5">
                      {[0, 1, 2].map((dot) => (
                        <motion.div
                          key={dot}
                          animate={{ y: [0, -6, 0], opacity: [0.3, 1, 0.3] }}
                          transition={{ duration: 0.6, repeat: Infinity, delay: dot * 0.15 }}
                          className="w-2 h-2 bg-cyan-400 rounded-full shadow-lg shadow-cyan-400/50"
                        />
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t border-neutral-800 bg-neutral-950/30 backdrop-blur-md">
              <form onSubmit={handleSendMessage} className="flex gap-3">
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="Type a message..."
                  disabled={sending}
                  className="flex-1 bg-neutral-800/50 border border-neutral-700/50 rounded-xl px-4 py-3 text-white text-sm placeholder-neutral-500 focus:outline-none focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/20 transition-all disabled:opacity-50"
                />
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  type="submit"
                  disabled={!messageInput.trim() || sending}
                  className="px-5 py-3 bg-gradient-to-r from-violet-600 to-cyan-600 rounded-xl font-semibold text-sm hover:shadow-lg hover:shadow-violet-500/30 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  {sending ? '...' : 'Send'}
                </motion.button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 3, repeat: Infinity }}
            >
              <MessageCircle className="w-16 h-16 text-violet-500/20 mx-auto mb-4" />
            </motion.div>
            <h2 className="text-xl font-bold mb-2">Select a Conversation</h2>
            <p className="text-neutral-500 text-sm max-w-sm">
              Choose a member from the sidebar to start chatting about skill swaps.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
