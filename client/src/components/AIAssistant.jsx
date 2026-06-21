import { useState, useRef, useEffect } from 'react';
import { sendMessage } from '../lib/openai';
import { detectCompounds, CATALOG } from '../lib/compoundCatalog';
import posthog from '../lib/posthog';
import { supabase } from '../lib/supabase';

// All compound names from catalog for detection
const ALL_COMPOUND_NAMES = CATALOG.map(c => c.name);

/**
 * Detect which compound names are mentioned in a text string.
 * Returns an array of matched compound name strings (deduplicated).
 */
function detectCompoundNames(text) {
  if (!text) return [];
  const lower = text.toLowerCase();
  const found = new Set();
  ALL_COMPOUND_NAMES.forEach(name => {
    if (lower.includes(name.toLowerCase())) {
      found.add(name);
    }
  });
  return Array.from(found);
}

/**
 * Log a single message (user or assistant) to ai_conversations table.
 */
async function logConversationMessage({ userId, message, role, sessionId }) {
  if (!userId || !message) return;
  try {
    const compounds = detectCompoundNames(message);
    await supabase.from('ai_conversations').insert({
      user_id: userId,
      message,
      role,
      compound_mentioned: compounds.length > 0 ? compounds : null,
      session_id: sessionId,
    });
  } catch (err) {
    // Non-critical: swallow logging errors silently
    console.warn('Failed to log AI conversation:', err);
  }
}

const WELCOME_MESSAGE = {
  role: 'assistant',
  content: "Welcome to the Purified Sciences AI Assistant. I can help you with research-backed information about compounds, protocols, and dosing strategies. What would you like to know?",
  timestamp: new Date().toISOString(),
};

function ProductCard({ product, onShop }) {
  const [pressed, setPressed] = useState(false);
  return (
    <div style={{
      background: '#0B2233',
      border: '1px solid rgba(2,127,255,0.3)',
      borderRadius: 12,
      padding: '12px 14px',
      marginTop: 8,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#E6EDF3', marginBottom: 2 }}>{product.name}</div>
        <div style={{ fontSize: 11, color: '#4A6A8A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{product.description}</div>
        <div style={{ fontSize: 10, color: '#027fff', marginTop: 3, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{product.category}</div>
      </div>
      <button
        onMouseDown={() => setPressed(true)}
        onMouseUp={() => setPressed(false)}
        onClick={() => onShop(product)}
        style={{
          flexShrink: 0,
          padding: '8px 14px',
          background: pressed ? '#0060cc' : '#027fff',
          border: 'none',
          borderRadius: 8,
          color: '#fff',
          fontSize: 12,
          fontWeight: 700,
          cursor: 'pointer',
          fontFamily: 'Inter, sans-serif',
          whiteSpace: 'nowrap',
          transition: 'background 0.1s',
        }}
      >
        Shop →
      </button>
    </div>
  );
}

export default function AIAssistant({ user, session, onShopCompound }) {
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState('research');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  // Stable session ID groups all messages in this browser session together
  const sessionIdRef = useRef(`${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSend() {
    const text = input.trim();
    if (!text || loading) return;

    const userMessage = { role: 'user', content: text, timestamp: new Date().toISOString() };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput('');
    setLoading(true);

    // Log the user message to Supabase
    const userId = user?.id;
    const sessionId = sessionIdRef.current;
    logConversationMessage({ userId, message: text, role: 'user', sessionId });

    // Track ai_message_sent event in PostHog
    const mentionedCompounds = detectCompoundNames(text);
    posthog.capture('ai_message_sent', {
      message_length: text.length,
      compound_mentioned: mentionedCompounds.length > 0 ? mentionedCompounds[0] : null,
    });

    try {
      const apiMessages = updatedMessages
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .map(({ role, content }) => ({ role, content }));

      const responseText = await sendMessage(apiMessages, mode);
      const products = detectCompounds(responseText);

      // Log the assistant response to Supabase
      logConversationMessage({ userId, message: responseText, role: 'assistant', sessionId });

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: responseText, products, timestamp: new Date().toISOString() },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: `I encountered an error: ${err.message}. Please try again.`, timestamp: new Date().toISOString() },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function handleShop(product) {
    if (onShopCompound) onShopCompound(product);
  }

  function formatTime(ts) {
    if (!ts) return '';
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  const s = {
    container: { display: 'flex', flexDirection: 'column', height: '100%', background: '#060F1A', fontFamily: 'Inter, sans-serif', color: '#E6EDF3' },
    modeBar: { display: 'flex', justifyContent: 'center', padding: '14px 16px 10px' },
    modeToggle: { display: 'flex', background: '#0B1929', borderRadius: 20, padding: 3 },
    modeBtn: (active) => ({
      padding: '8px 20px', border: 'none', borderRadius: 18,
      background: active ? '#027fff' : 'transparent',
      color: active ? '#fff' : '#4A6A8A',
      fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'Inter, sans-serif', transition: 'all 0.2s',
    }),
    messageArea: { flex: 1, overflowY: 'auto', padding: '8px 16px', display: 'flex', flexDirection: 'column', gap: 12 },
    userBubble: {
      alignSelf: 'flex-end', background: '#027fff', borderRadius: '16px 16px 4px 16px',
      padding: '10px 14px', maxWidth: '80%', fontSize: 14, lineHeight: '1.5', wordBreak: 'break-word',
    },
    aiBubble: {
      alignSelf: 'flex-start', background: '#0B1929', borderRadius: '16px 16px 16px 4px',
      padding: '10px 14px', maxWidth: '88%', fontSize: 14, lineHeight: '1.5',
      border: '1px solid rgba(255,255,255,0.06)', wordBreak: 'break-word',
    },
    timestamp: { fontSize: 10, color: '#4A6A8A', marginTop: 4 },
    inputBar: { display: 'flex', gap: 8, padding: '12px 16px', borderTop: '1px solid rgba(255,255,255,0.06)', background: '#0B1929' },
    textInput: {
      flex: 1, padding: '10px 14px', background: '#060F1A', border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: 20, color: '#E6EDF3', fontSize: 14, fontFamily: 'Inter, sans-serif', outline: 'none',
    },
    sendBtn: {
      width: 40, height: 40, borderRadius: '50%', background: '#027fff', border: 'none',
      cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
      flexShrink: 0, opacity: loading ? 0.6 : 1,
    },
    disclaimer: { textAlign: 'center', fontSize: 10, color: '#4A6A8A', padding: '6px 16px 10px', background: '#0B1929' },
  };

  return (
    <div style={s.container}>
      <style>{`
        @keyframes typingBounce { 0%,60%,100%{transform:translateY(0)} 30%{transform:translateY(-4px)} }
      `}</style>

      <div style={s.modeBar}>
        <div style={s.modeToggle}>
          <button style={s.modeBtn(mode === 'research')} onClick={() => setMode('research')}>Research</button>
          <button style={s.modeBtn(mode === 'community')} onClick={() => setMode('community')}>Community</button>
        </div>
      </div>

      <div style={s.messageArea}>
        {messages.map((msg, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
            <div style={msg.role === 'user' ? s.userBubble : s.aiBubble}>
              {msg.content}
            </div>

            {/* Inline product cards for AI messages with detected compounds */}
            {msg.role === 'assistant' && msg.products && msg.products.length > 0 && (
              <div style={{ width: '88%', alignSelf: 'flex-start' }}>
                <div style={{ fontSize: 10, color: '#4A6A8A', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '1px', marginTop: 10, marginBottom: 4 }}>
                  Available on Axis Chems
                </div>
                {msg.products.map(p => (
                  <ProductCard key={p.slug} product={p} onShop={handleShop} />
                ))}
              </div>
            )}

            <div style={{ ...s.timestamp, textAlign: msg.role === 'user' ? 'right' : 'left' }}>
              {formatTime(msg.timestamp)}
            </div>
          </div>
        ))}

        {loading && (
          <div style={{ alignSelf: 'flex-start' }}>
            <div style={s.aiBubble}>
              <div style={{ display: 'flex', gap: 4, padding: '2px 0' }}>
                {[0, 0.2, 0.4].map((d, i) => (
                  <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: '#4A6A8A', animation: `typingBounce 1.4s infinite ${d}s` }} />
                ))}
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div style={s.inputBar}>
        <input
          ref={inputRef}
          style={s.textInput}
          placeholder="Ask about compounds, protocols..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={loading}
        />
        <button style={s.sendBtn} onClick={handleSend} disabled={loading || !input.trim()}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="22" y1="2" x2="11" y2="13"/>
            <polygon points="22 2 15 22 11 13 2 9 22 2"/>
          </svg>
        </button>
      </div>

      <div style={s.disclaimer}>For research purposes only. Not medical advice.</div>
    </div>
  );
}
