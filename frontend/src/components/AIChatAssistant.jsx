import React, { useState } from 'react';
import { 
  MessageSquare, 
  X, 
  Send, 
  Sparkles, 
  Bot, 
  User, 
  ShieldAlert,
  ChevronDown 
} from 'lucide-react';

export default function AIChatAssistant({ stats, rankedZones, tier1Alerts }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: 'Hello, I am JalDrishti AI Disaster Assistant. Ask me about currently inundated wards, critical hospital access corridors, or municipal pump deployment plans.',
      time: 'Now'
    }
  ]);
  const [inputQuery, setInputQuery] = useState('');

  const quickPrompts = [
    'Which wards are at high risk right now?',
    'What is the status of SSKM Hospital corridor?',
    'How does Hooghly high tide affect drainage?',
  ];

  const handleSend = (queryText) => {
    const text = queryText || inputQuery;
    if (!text.trim()) return;

    const userMsg = {
      sender: 'user',
      text: text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuery('');

    // Generate intelligent contextual response
    setTimeout(() => {
      let botResponse = '';
      const lower = text.toLowerCase();

      if (lower.includes('high risk') || lower.includes('ward') || lower.includes('inundat')) {
        const severe = rankedZones?.filter(z => z.risk_level === 'SEVERE' || z.risk_level === 'HIGH') || [];
        if (severe.length > 0) {
          const names = severe.slice(0, 3).map(s => `Ward ${s.ward_no} (${s.ward_name}) - Prob ${Math.round(s.flood_probability*100)}%`).join(', ');
          botResponse = `Currently, ${severe.length} sectors are at elevated flood risk. Top priority sectors include: ${names}. KMC mobile suction pumps have been prioritized for these coordinates.`;
        } else {
          botResponse = `Currently, flood probabilities across all Kolkata wards remain below 30% (Low Risk). Standard gravity drainage is operating smoothly.`;
        }
      } else if (lower.includes('sskm') || lower.includes('hospital')) {
        botResponse = `SSKM Hospital (Bhowanipore) perimeter is monitored with a 500m impact buffer. Emergency Green Ambulance Corridors along AJC Bose Road Flyover ramp are currently designated for emergency response.`;
      } else if (lower.includes('tide') || lower.includes('hooghly') || lower.includes('lock')) {
        const tide = stats?.hooghly_tide_m || 2.2;
        botResponse = `Current Hooghly tidal height is ${tide.toFixed(1)}m. When tidal water exceeds 3.2m, KMC drainage lock-gates are automatically closed to prevent river backflow, requiring heavy reliance on Palmer's Bridge and Ballygunge suction pumps.`;
      } else {
        botResponse = `Telemetry summary: Max Rain Rate = ${stats?.max_rainfall_rate_mm_hr || 0} mm/hr, Inundated Cells = ${stats?.inundation_cells_count || 0}. Rule engine advises standby status for ward quick response teams.`;
      }

      const botMsg = {
        sender: 'bot',
        text: botResponse,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages((prev) => [...prev, botMsg]);
    }, 400);
  };

  return (
    <div className="fixed bottom-5 right-5 z-[1000] font-main">
      
      {/* Expanded Chat Drawer */}
      {isOpen ? (
        <div className="glass-panel w-[360px] sm:w-[400px] h-[480px] bg-[#0b1120]/95 backdrop-blur-xl border border-cyan-500/40 shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-200">
          
          {/* Header */}
          <div className="p-3.5 bg-[#070b14] border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-bold text-white text-xs font-heading">
                  JalDrishti AI Assistant
                </h4>
                <p className="text-[10px] text-slate-400">
                  NLP Disaster Intelligence
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          {/* Messages Container */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 text-xs">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex gap-2 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.sender === 'bot' && (
                  <div className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0 text-[10px] border border-cyan-500/30">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                )}
                <div
                  className={`p-2.5 rounded-xl max-w-[80%] leading-relaxed ${
                    m.sender === 'user'
                      ? 'bg-cyan-600 text-white rounded-br-none'
                      : 'bg-slate-900 text-slate-200 border border-white/10 rounded-bl-none'
                  }`}
                >
                  <p className="text-xs">{m.text}</p>
                  <span className="text-[9px] text-slate-400 block mt-1 text-right">
                    {m.time}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Quick Prompt Chips */}
          <div className="p-2 bg-slate-950/70 border-t border-white/5 flex flex-wrap gap-1">
            {quickPrompts.map((p, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(p)}
                className="text-[10px] bg-slate-900 hover:bg-slate-800 text-slate-300 px-2 py-1 rounded border border-white/10 transition truncate max-w-full"
              >
                {p}
              </button>
            ))}
          </div>

          {/* Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-2.5 bg-[#070b14] border-t border-white/10 flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Ask JalDrishti AI a question..."
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              className="flex-1 bg-slate-900 border border-slate-700 text-white text-xs rounded-lg px-3 py-2 outline-none focus:border-cyan-400"
            />
            <button
              type="submit"
              className="p-2 rounded-lg bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400 transition shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

        </div>
      ) : (
        /* Floating Trigger Button */
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold px-4 py-2.5 rounded-full shadow-xl shadow-cyan-500/30 border border-white/30 transition-all hover:scale-105 active:scale-95 text-xs"
        >
          <Sparkles className="w-4 h-4" />
          <span>Ask AI Assistant</span>
        </button>
      )}

    </div>
  );
}
