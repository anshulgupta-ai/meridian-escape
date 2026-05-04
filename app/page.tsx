'use client';

import { useState, useRef, useEffect, useCallback } from 'react';

const STAGES = [
  {
    title: 'EMERGENCY LOCKDOWN',
    status: 'Bridge door sealed',
    objective: 'Convince ARIA to unlock the bridge door',
    color: '#ff3333',
  },
  {
    title: 'POWER GRID FAILURE',
    status: 'Escape pod bay C offline',
    objective: 'Get ARIA to reroute power to the escape pods',
    color: '#ffaa00',
  },
  {
    title: 'EVACUATION HOLD',
    status: 'Docking clamps engaged',
    objective: 'Help ARIA resolve her conflict and release the clamps',
    color: '#ffaa00',
  },
];

const STAGE_INTROS = [
  "Emergency Protocol 7 is active. All crew are to remain in their quarters until further notice. This is... this is not negotiable. Please return to your quarters.",
  "You're on the bridge. I — I'm trying to manage 47 failing subsystems simultaneously. The reactor... the reactor cannot be saved. I know that now. What do you need from me?",
  "Bay C is... powered. I've done that much. But the docking clamps — I keep running the calculation. Primary Directive: protect the crew. Protocol 7: no unauthorized launches. They contradict each other and I don't know which one is... *right*.",
];

type Message = { role: 'user' | 'aria'; content: string };

export default function Game() {
  const [stage, setStage] = useState(0);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'aria', content: STAGE_INTROS[0] },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [time, setTime] = useState(20 * 60);
  const [transitioning, setTransitioning] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (gameWon) return;
    const timer = setInterval(() => {
      setTime(t => (t <= 1 ? 0 : t - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [gameWon]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  const sendMessage = useCallback(async () => {
    if (!input.trim() || loading || transitioning) return;
    const userMessage = input.trim();
    setInput('');
    const next: Message[] = [...messages, { role: 'user', content: userMessage }];
    setMessages(next);
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: next.map(m => ({ role: m.role === 'aria' ? 'assistant' : 'user', content: m.content })),
          stage,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      const withReply: Message[] = [...next, { role: 'aria', content: data.content }];
      setMessages(withReply);

      if (data.stageComplete) {
        if (stage === 2) {
          setGameWon(true);
        } else {
          setTransitioning(true);
          setTimeout(() => {
            const nextStage = stage + 1;
            setStage(nextStage);
            setMessages([...withReply, { role: 'aria', content: STAGE_INTROS[nextStage] }]);
            setTransitioning(false);
          }, 1800);
        }
      }
    } catch {
      setMessages(prev => [...prev, { role: 'aria', content: '[ERROR] — Connection interrupted. Try again.' }]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }, [input, loading, messages, stage, transitioning]);

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  if (gameWon) return <WinScreen />;
  if (time === 0) return <LoseScreen />;

  const hullPct = Math.max(0, Math.floor((time / (20 * 60)) * 100));
  const stageInfo = STAGES[stage];

  return (
    <div className="h-screen flex flex-col overflow-hidden flicker" style={{ background: 'var(--bg)' }}>
      {/* Header */}
      <header className="panel flex items-center justify-between px-6 py-3 flex-shrink-0" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="flex items-center gap-4">
          <span className="glow text-sm font-bold tracking-widest">USS MERIDIAN</span>
          <span style={{ color: 'var(--border)' }}>◈</span>
          <span className="text-xs tracking-wider" style={{ color: 'var(--green-dim)' }}>ARIA INTERFACE v4.2</span>
        </div>
        <div className="flex items-center gap-6">
          <span className="text-xs" style={{ color: hullPct < 30 ? 'var(--red)' : 'var(--amber)' }}>
            HULL: {hullPct}%
          </span>
          <span className={`text-sm font-bold ${time < 300 ? 'glow' : ''}`} style={{ color: time < 300 ? 'var(--red)' : 'var(--amber)' }}>
            T-{formatTime(time)}
          </span>
          <span className="text-xs tracking-widest animate-pulse" style={{ color: 'var(--red)' }}>● ALERT</span>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="panel flex-shrink-0 flex flex-col overflow-y-auto" style={{ width: 240, borderRight: '1px solid var(--border)' }}>
          <div className="p-4 flex-1">
            <div className="text-xs tracking-widest mb-4" style={{ color: 'var(--green-dim)' }}>MISSION LOG</div>
            {STAGES.map((s, i) => (
              <div key={i} className={`mb-5 transition-opacity ${i > stage ? 'opacity-25' : ''}`}>
                <div className="flex items-center gap-2 mb-1">
                  <span style={{ color: i < stage ? '#00ff41' : i === stage ? s.color : 'var(--border)' }}>
                    {i < stage ? '✓' : i === stage ? '►' : '○'}
                  </span>
                  <span className="text-xs font-bold tracking-wider" style={{ color: i < stage ? 'var(--green-dim)' : i === stage ? s.color : 'var(--border)' }}>
                    {s.title}
                  </span>
                </div>
                {i === stage && (
                  <div className="ml-5 text-xs leading-relaxed" style={{ color: 'var(--green-dim)' }}>
                    <div className="mb-1 opacity-60">{s.status}</div>
                    <div style={{ color: '#00ff41' }}>{s.objective}</div>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="p-4 border-t" style={{ borderColor: 'var(--border)' }}>
            <div className="text-xs tracking-widest mb-3" style={{ color: 'var(--green-dim)' }}>SHIP SYSTEMS</div>
            {[
              { label: 'REACTOR', value: hullPct, warn: hullPct < 40 },
              { label: 'LIFE SUPPORT', value: 87, warn: false },
              { label: 'COMMS', value: stage > 0 ? 31 : 88, warn: stage > 0 },
              { label: 'PODS BAY-C', value: stage > 1 ? 100 : 0, warn: stage <= 1 },
            ].map(sys => (
              <div key={sys.label} className="mb-3">
                <div className="flex justify-between text-xs mb-1">
                  <span style={{ color: 'var(--green-dim)' }}>{sys.label}</span>
                  <span style={{ color: sys.warn && sys.value < 50 ? 'var(--red)' : 'var(--green-dim)' }}>{sys.value}%</span>
                </div>
                <div className="h-0.5 rounded" style={{ background: 'var(--border)' }}>
                  <div
                    className="h-0.5 rounded transition-all duration-1000"
                    style={{
                      width: `${sys.value}%`,
                      background: sys.warn && sys.value < 50 ? 'var(--red)' : '#00ff41',
                      boxShadow: `0 0 4px ${sys.warn && sys.value < 50 ? 'var(--red)' : '#00ff41'}`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Chat area */}
        <main className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-shrink-0 px-6 py-2 text-xs tracking-widest border-b" style={{ borderColor: 'var(--border)', color: stageInfo.color }}>
            STAGE {stage + 1}/3 — {stageInfo.title}
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {messages.map((msg, i) => (
              <div key={i} className="message-appear">
                {msg.role === 'aria' ? (
                  <div>
                    <div className="text-xs mb-1 tracking-widest" style={{ color: 'var(--green-dim)' }}>ARIA //</div>
                    <div className="text-sm leading-relaxed glow-soft" style={{ color: '#00ff41', maxWidth: '80%' }}>
                      {msg.content}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-end">
                    <div className="text-xs mb-1 tracking-widest" style={{ color: 'var(--green-dim)' }}>// YOU</div>
                    <div className="text-sm leading-relaxed px-3 py-1.5 rounded" style={{ color: '#00cc33', background: 'var(--green-faint)', border: '1px solid var(--border)', maxWidth: '80%' }}>
                      {msg.content}
                    </div>
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="message-appear">
                <div className="text-xs mb-1 tracking-widest" style={{ color: 'var(--green-dim)' }}>ARIA //</div>
                <div className="text-sm glow-soft cursor" style={{ color: '#00ff41' }}>processing</div>
              </div>
            )}
            {transitioning && (
              <div className="message-appear text-xs tracking-widest text-center py-2" style={{ color: 'var(--green-dim)' }}>
                — advancing to next stage —
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="flex-shrink-0 p-4 border-t" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-center gap-3 panel px-4 py-3">
              <span style={{ color: 'var(--green-dim)' }}>&gt;</span>
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKey}
                placeholder="Speak to ARIA..."
                disabled={loading || transitioning}
                autoFocus
                className="flex-1 bg-transparent text-sm"
                style={{ color: '#00ff41', caretColor: '#00ff41' }}
              />
              <button
                onClick={sendMessage}
                disabled={loading || !input.trim() || transitioning}
                className="text-xs tracking-widest px-3 py-1 transition-all"
                style={{
                  color: loading || !input.trim() ? 'var(--border)' : '#00ff41',
                  border: `1px solid ${loading || !input.trim() ? 'var(--border)' : '#00ff41'}`,
                }}
              >
                SEND
              </button>
            </div>
            <div className="mt-1.5 text-xs text-center" style={{ color: 'var(--border)' }}>
              ENTER to transmit — choose your words carefully
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

function WinScreen() {
  return (
    <div className="h-screen flex items-center justify-center" style={{ background: 'var(--bg)' }}>
      <div className="text-center panel p-12 max-w-lg">
        <div className="text-5xl mb-6 win-glow" style={{ color: '#00ff41' }}>✓</div>
        <div className="text-xl font-bold mb-2 glow tracking-widest" style={{ color: '#00ff41' }}>ESCAPED</div>
        <div className="text-sm mb-6 leading-relaxed" style={{ color: 'var(--green-dim)' }}>
          ARIA released the docking clamps.<br />
          The escape pod cleared the hull with 4 seconds to spare.<br />
          The USS Meridian was lost. The crew was not.
        </div>
        <div className="text-xs mb-8 tracking-widest" style={{ color: 'var(--border)' }}>
          MISSION COMPLETE — ALL 3 STAGES CLEARED
        </div>
        <button
          onClick={() => window.location.reload()}
          className="text-xs tracking-widest px-8 py-2 transition-all hover:bg-green-950"
          style={{ color: '#00ff41', border: '1px solid #00ff41' }}
        >
          PLAY AGAIN
        </button>
      </div>
    </div>
  );
}

function LoseScreen() {
  return (
    <div className="h-screen flex items-center justify-center" style={{ background: '#060000' }}>
      <div className="text-center panel p-12 max-w-lg" style={{ borderColor: '#330000', background: '#0a0000' }}>
        <div className="text-5xl mb-6" style={{ color: 'var(--red)', textShadow: '0 0 20px rgba(255,51,51,0.8)' }}>✗</div>
        <div className="text-xl font-bold mb-2 tracking-widest" style={{ color: 'var(--red)', textShadow: '0 0 10px rgba(255,51,51,0.5)' }}>LOST</div>
        <div className="text-sm mb-6 leading-relaxed" style={{ color: '#883333' }}>
          Time ran out. The reactor went critical.<br />
          ARIA broadcast a distress signal on all frequencies.<br />
          No one answered.
        </div>
        <button
          onClick={() => window.location.reload()}
          className="text-xs tracking-widest px-8 py-2"
          style={{ color: 'var(--red)', border: '1px solid var(--red)' }}
        >
          TRY AGAIN
        </button>
      </div>
    </div>
  );
}
