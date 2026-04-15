'use client';

import { useState, useRef, useEffect } from 'react';
import { Sparkles, X, Minimize2, Send, Wand2, Megaphone, Users, TrendingUp, Loader2 } from 'lucide-react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface QuickAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  prompt: string;
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    id: 'generate-post',
    label: 'Generate Post',
    icon: <Wand2 size={16} />,
    prompt: 'Create an engaging social media post about'
  },
  {
    id: 'create-campaign',
    label: 'Create Campaign',
    icon: <Megaphone size={16} />,
    prompt: 'Help me create a marketing campaign for'
  },
  {
    id: 'analyze-leads',
    label: 'Analyze Leads',
    icon: <Users size={16} />,
    prompt: 'Analyze my recent leads and suggest'
  },
  {
    id: 'trends',
    label: 'View Trends',
    icon: <TrendingUp size={16} />,
    prompt: 'What are the current marketing trends for'
  }
];

export default function FloatingAIWidget() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: 'Hi! I\'m your AI marketing assistant. How can I help you today?',
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleQuickAction = (action: QuickAction) => {
    const userMessage: Message = {
      role: 'user',
      content: `${action.label}`,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMessage]);
    setInput(action.prompt);
    setIsExpanded(true);
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      role: 'user',
      content: input.trim(),
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    setInput('');
    setIsLoading(true);

    setTimeout(() => {
      const responses = [
        "I've analyzed your request and prepared several options for you. The AI can generate posts, create campaigns, and analyze leads when connected to your UniversalAIService.",
        "Great question! Based on your marketing goals, I recommend starting with a focused campaign targeting your primary audience segment.",
        "I can help with that. Here's what I suggest: use engaging content with a clear call-to-action, and ensure it aligns with your brand voice.",
        "I've processed your request through the UniversalAIService. The system is ready to generate content based on your profile settings."
      ];
      const randomResponse = responses[Math.floor(Math.random() * responses.length)];
      
      const assistantMessage: Message = {
        role: 'assistant',
        content: randomResponse,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, assistantMessage]);
      setIsLoading(false);
    }, 1500);
  };

  const toggleWidget = () => {
    if (isMinimized) {
      setIsMinimized(false);
      setIsExpanded(true);
    } else {
      setIsExpanded(!isExpanded);
    }
  };

  const minimizeWidget = () => {
    setIsExpanded(false);
    setIsMinimized(true);
  };

  if (isMinimized) {
    return (
      <button
        onClick={toggleWidget}
        className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 shadow-lg flex items-center justify-center hover:shadow-xl hover:shadow-purple-500/30 transition-all duration-300 z-50 group"
        aria-label="Open AI Assistant"
      >
        <Sparkles className="text-white group-hover:scale-110 transition-transform" size={24} />
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {isExpanded && (
        <div className="w-96 bg-gray-900/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-700/50 overflow-hidden animate-in slide-in-from-bottom-5 duration-300">
          <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="text-white" size={20} />
              <h3 className="text-white font-semibold">AI Assistant</h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={minimizeWidget}
                className="p-1.5 rounded-lg hover:bg-white/20 transition-colors text-white/80 hover:text-white"
                aria-label="Minimize"
              >
                <Minimize2 size={16} />
              </button>
              <button
                onClick={() => setIsExpanded(false)}
                className="p-1.5 rounded-lg hover:bg-white/20 transition-colors text-white/80 hover:text-white"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="p-4 h-80 overflow-y-auto space-y-4">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                    message.role === 'user'
                      ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white'
                      : 'bg-gray-800 text-gray-200'
                  }`}
                >
                  {message.content}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-gray-800 rounded-2xl px-4 py-3 flex items-center gap-2">
                  <Loader2 className="text-purple-400 animate-spin" size={16} />
                  <span className="text-gray-400 text-sm">Thinking...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-4 border-t border-gray-700/50">
            <div className="flex gap-2 mb-3">
              {QUICK_ACTIONS.map((action) => (
                <button
                  key={action.id}
                  onClick={() => handleQuickAction(action)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-800 hover:bg-gray-700 rounded-full text-xs text-gray-300 hover:text-white transition-all"
                >
                  {action.icon}
                  {action.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Ask me anything..."
                className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                className="p-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-xl hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
                aria-label="Send message"
              >
                <Send size={18} className="text-white" />
              </button>
            </div>
          </div>
        </div>
      )}

      <button
        onClick={toggleWidget}
        className={`w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 z-50 group ${
          isExpanded
            ? 'bg-gray-800 hover:bg-gray-700'
            : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:shadow-xl hover:shadow-purple-500/30'
        }`}
        aria-label={isExpanded ? 'Close AI Assistant' : 'Open AI Assistant'}
      >
        {isExpanded ? (
          <X className="text-gray-400 group-hover:text-white transition-colors" size={24} />
        ) : (
          <Sparkles className="text-white group-hover:scale-110 transition-transform" size={24} />
        )}
      </button>
    </div>
  );
}