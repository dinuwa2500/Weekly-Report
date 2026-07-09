'use strict';
'use client';

import React, { useState, useRef, useEffect } from 'react';
import apiClient from '@/shared/api/apiClient';

interface Message {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: Date;
}

interface AIChatWidgetProps {
  weekStartDate?: string;
  weekEndDate?: string;
}

export default function AIChatWidget({ weekStartDate, weekEndDate }: AIChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: '### 🤖 Hello Manager!\n\nI am your PM Assistant. Ask me queries about team tasks, unresolved blockers, or workload metrics.\n\nQuick prompt suggestions:\n- **"List active blockers"**\n- **"Analyze workload distribution"**\n- **"Weekly accomplishments summary"**',
      timestamp: new Date(),
    },
  ]);
  const [inputMsg, setInputMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Suggestions list
  const suggestions = [
    { label: '⚠️ Blockers', text: 'List active blockers' },
    { label: '⏱️ Workload', text: 'Analyze workload distribution' },
    { label: '🏆 Achievements', text: 'Summarize weekly accomplishments' },
  ];

  // Auto-scroll to bottom of conversation
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, isOpen]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;

    const userMessage: Message = {
      id: Math.random().toString(),
      sender: 'user',
      text: text.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputMsg('');
    setLoading(true);

    try {
      const response = await apiClient.post<{ status: string; data: { reply: string } }>('/ai/chat', {
        message: text.trim(),
        weekStartDate,
        weekEndDate,
      });

      const assistantMessage: Message = {
        id: Math.random().toString(),
        sender: 'assistant',
        text: response.data.data.reply,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err: any) {
      console.error(err);
      const assistantMessage: Message = {
        id: Math.random().toString(),
        sender: 'assistant',
        text: '### ✕ Connection Failed\n\nUnable to retrieve response from AI chat server. Verify that your backend server is active.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(inputMsg);
  };

  // Custom Inline Markdown Renderer for presenting bold, italics and headers cleanly
  const parseInlineMarkdown = (content: string) => {
    const boldRegex = /(\*\*.*?\*\*)/g;
    const parts = content.split(boldRegex);

    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} className="font-extrabold text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }

      // Check for italics
      if (part.startsWith('*') && part.endsWith('*')) {
        return (
          <em key={idx} className="italic text-zinc-300">
            {part.slice(1, -1)}
          </em>
        );
      }
      return part;
    });
  };

  const renderMarkdown = (text: string) => {
    if (!text) return null;
    return text.split('\n').map((line, lineIdx) => {
      const trimmed = line.trim();

      if (trimmed.startsWith('### ')) {
        return (
          <h4 key={lineIdx} className="font-bold text-xs text-violet-300 mt-3 mb-1.5 uppercase tracking-wide">
            {trimmed.replace('### ', '')}
          </h4>
        );
      }

      if (trimmed.startsWith('#### ')) {
        return (
          <h5 key={lineIdx} className="font-bold text-[11px] text-white mt-2 mb-1">
            {trimmed.replace('#### ', '')}
          </h5>
        );
      }

      if (trimmed.startsWith('- ')) {
        return (
          <li key={lineIdx} className="list-disc list-inside text-xs text-zinc-350 ml-2 mb-1 leading-relaxed">
            {parseInlineMarkdown(trimmed.replace('- ', ''))}
          </li>
        );
      }

      if (trimmed === '') {
        return <div key={lineIdx} className="h-1.5" />;
      }

      return (
        <p key={lineIdx} className="text-xs text-zinc-350 leading-relaxed mb-1">
          {parseInlineMarkdown(trimmed)}
        </p>
      );
    });
  };

  return (
    <div className="fixed bottom-6 right-6 z-55 flex flex-col items-end">
      
      {/* CHAT popup BOX */}
      {isOpen && (
        <div className="w-[360px] h-[480px] bg-zinc-900/95 border border-zinc-800 rounded-2xl shadow-2xl flex flex-col mb-4 overflow-hidden backdrop-blur-xl">
          {/* Header */}
          <div className="bg-zinc-950 border-b border-zinc-850 p-4 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-violet-500 animate-pulse" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">AI Project Assistant</h4>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMessages([messages[0]])}
                className="text-[10px] text-zinc-500 hover:text-zinc-300 transition-colors uppercase font-semibold cursor-pointer"
                title="Clear thread history"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-zinc-500 hover:text-zinc-300 transition-colors text-xs ml-1 cursor-pointer font-bold"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Messages window */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl p-3 text-xs leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-violet-600 text-white rounded-tr-none'
                      : 'bg-zinc-950/65 text-zinc-300 border border-zinc-850 rounded-tl-none'
                  }`}
                >
                  {msg.sender === 'user' ? msg.text : renderMarkdown(msg.text)}
                </div>
                <span className="text-[8px] text-zinc-650 mt-1 px-1">
                  {msg.timestamp.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-zinc-550 italic text-[10px] py-1">
                <span className="animate-bounce">●</span>
                <span className="animate-bounce [animation-delay:0.2s]">●</span>
                <span className="animate-bounce [animation-delay:0.4s]">●</span>
                <span>Synthesizing report context...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick suggestions pills */}
          <div className="px-4 py-2 border-t border-zinc-850 bg-zinc-950/20 flex gap-2 overflow-x-auto whitespace-nowrap scrollbar-none">
            {suggestions.map((sug, i) => (
              <button
                key={i}
                type="button"
                onClick={() => sendMessage(sug.text)}
                className="cursor-pointer bg-zinc-950 hover:bg-zinc-850 border border-zinc-800 text-[10px] font-semibold text-zinc-300 px-2.5 py-1 rounded-full transition-all shrink-0 active:scale-95"
              >
                {sug.label}
              </button>
            ))}
          </div>

          {/* Action shortcuts row */}
          <div className="px-3 py-2 bg-zinc-950 border-t border-zinc-850 flex gap-2">
            <button
              type="button"
              onClick={() => sendMessage('Draft Executive Summary Email')}
              className="flex-1 cursor-pointer bg-violet-950/45 hover:bg-violet-900/50 border border-violet-900/50 text-[10px] font-bold text-violet-300 py-2 px-1 rounded-xl transition-all duration-200 text-center flex items-center justify-center gap-1 active:scale-95 hover:border-violet-550 shadow-md shadow-violet-950/20"
            >
              📊 Draft Exec Summary
            </button>
            <button
              type="button"
              onClick={() => sendMessage('Detect Resource Imbalances')}
              className="flex-1 cursor-pointer bg-violet-950/45 hover:bg-violet-900/50 border border-violet-900/50 text-[10px] font-bold text-violet-300 py-2 px-1 rounded-xl transition-all duration-200 text-center flex items-center justify-center gap-1 active:scale-95 hover:border-violet-550 shadow-md shadow-violet-950/20"
            >
              🔍 Detect Imbalances
            </button>
          </div>

          {/* Input form */}
          <form onSubmit={handleSubmit} className="p-3 bg-zinc-950 border-t border-zinc-850 flex gap-2">
            <input
              type="text"
              required
              placeholder="Ask about team activity or hours..."
              value={inputMsg}
              onChange={(e) => setInputMsg(e.target.value)}
              className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-violet-500 transition-all text-white placeholder-zinc-700"
            />
            <button
              type="submit"
              disabled={loading || !inputMsg.trim()}
              className="bg-violet-650 hover:bg-violet-550 text-white rounded-xl px-3 py-2 text-xs font-bold transition-all disabled:opacity-50 flex items-center justify-center shrink-0 cursor-pointer"
            >
              Send
            </button>
          </form>
        </div>
      )}

      {/* FLOATING ACTION BUTTON */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="cursor-pointer h-12 w-12 rounded-full bg-gradient-to-tr from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 flex items-center justify-center text-white shadow-lg shadow-violet-500/20 active:scale-95 transition-all transform duration-200"
        title="Open Project Assistant Chat"
      >
        {isOpen ? (
          <span className="text-xl font-bold">✕</span>
        ) : (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
          </svg>
        )}
      </button>

    </div>
  );
}
