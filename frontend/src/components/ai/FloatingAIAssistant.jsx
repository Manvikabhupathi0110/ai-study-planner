import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  X,
  Send,
  Plus,
  Sparkles,
  Copy,
  Check,
  RotateCcw,
  BookOpen,
  ChevronDown,
  Layers,
  Maximize2,
  Minimize2,
  Trash2,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import api from '../../api/client.js';
import ContextSelectorModal from './ContextSelectorModal.jsx';
import LoadingSpinner from '../common/LoadingSpinner.jsx';
import Badge from '../common/Badge.jsx';

export const FloatingAIAssistant = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [currentConvoId, setCurrentConvoId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [convoDropdownOpen, setConvoDropdownOpen] = useState(false);

  // Assistant Configuration
  const [explanationLevel, setExplanationLevel] = useState('Intermediate');
  const [responseStyle, setResponseStyle] = useState('Detailed Explanation');

  // Attached syllabus context
  const [contextModalOpen, setContextModalOpen] = useState(false);
  const [activeContext, setActiveContext] = useState(null);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Load conversations on mount or when opening
  useEffect(() => {
    if (isOpen && conversations.length === 0) {
      loadInitialConversations();
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, isOpen]);

  const loadInitialConversations = async () => {
    try {
      const res = await api.get('/ai/conversations');
      const list = res.data || [];
      setConversations(list);
      if (list.length > 0) {
        loadConversation(list[0]._id);
      } else {
        startNewChat();
      }
    } catch (err) {
      console.warn('Failed to load conversations:', err);
    }
  };

  const loadConversation = async (id) => {
    try {
      setLoading(true);
      const res = await api.get(`/ai/conversations/${id}`);
      setCurrentConvoId(id);
      setMessages(res.data?.messages || []);
      if (res.data?.explanationLevel) setExplanationLevel(res.data.explanationLevel);
      if (res.data?.responseStyle) setResponseStyle(res.data.responseStyle);
      setConvoDropdownOpen(false);
    } catch (err) {
      console.warn('Failed to load conversation:', err);
    } finally {
      setLoading(false);
    }
  };

  const startNewChat = async () => {
    try {
      setLoading(true);
      const res = await api.post('/ai/conversations', {
        title: 'New Study Query',
        explanationLevel,
        responseStyle,
      });
      const newConvo = res.data;
      setConversations((prev) => [newConvo, ...prev.filter((c) => c._id !== newConvo._id)]);
      setCurrentConvoId(newConvo._id);
      setMessages([]);
      setConvoDropdownOpen(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    } catch (err) {
      console.warn('Failed to start new chat:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteConversation = async (id, e) => {
    e.stopPropagation();
    try {
      await api.delete(`/ai/conversations/${id}`);
      const remaining = conversations.filter((c) => c._id !== id);
      setConversations(remaining);
      if (currentConvoId === id) {
        if (remaining.length > 0) loadConversation(remaining[0]._id);
        else startNewChat();
      }
    } catch (err) {
      console.warn('Failed to delete conversation:', err);
    }
  };

  const handleSendMessage = async (customPrompt) => {
    const textToSend = (customPrompt || inputMessage).trim();
    if (!textToSend || loading) return;

    setInputMessage('');
    const userMsg = {
      role: 'user',
      content: textToSend,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const payload = {
        conversationId: currentConvoId,
        message: textToSend,
        explanationLevel,
        responseStyle,
      };

      if (activeContext) {
        payload.contextHierarchy = {
          subjectId: activeContext.subjectId,
          subjectName: activeContext.subjectName,
          chapterId: activeContext.chapterId,
          chapterName: activeContext.chapterName,
          topicId: activeContext.topicId,
          topicName: activeContext.topicName,
        };
      }

      const res = await api.post('/ai/chat', payload);

      if (res.data?.reply) {
        const assistantMsg = {
          role: 'assistant',
          content: res.data.reply,
          timestamp: new Date().toISOString(),
          provider: res.data.provider,
          modelUsed: res.data.modelUsed,
          fallbackUsed: res.data.fallbackUsed,
        };
        setMessages((prev) => [...prev, assistantMsg]);

        // Update conversation title if first message
        if (messages.length === 0 && res.data.conversationTitle) {
          setConversations((prev) =>
            prev.map((c) =>
              c._id === currentConvoId ? { ...c, title: res.data.conversationTitle } : c
            )
          );
        }
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `⚠️ Failed to receive response: ${err.response?.data?.message || err.message}. Please try again.`,
          timestamp: new Date().toISOString(),
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const quickPrompts = [
    'Explain this concept in simple terms with an intuitive analogy.',
    'Give me 3 practice problems with step-by-step solutions.',
    'Create a 15-minute high-yield revision summary.',
    'What are the most common exam pitfalls and misconceptions?',
  ];

  return (
    <>
      {/* Floating Trigger Button */}
      <div className="fixed bottom-6 right-6 z-50">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`group relative flex items-center justify-center w-14 h-14 rounded-full shadow-lg transition-all duration-300 ${
            isOpen
              ? 'bg-slate-800 text-white rotate-90 shadow-slate-900/30'
              : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/30 hover:scale-105 active:scale-95'
          }`}
          aria-label={isOpen ? 'Close AI Assistant' : 'Open AI Assistant'}
        >
          {isOpen ? (
            <X className="w-6 h-6 transition-transform" />
          ) : (
            <>
              <Bot className="w-7 h-7" />
              <span className="absolute top-0 right-0 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full" />
            </>
          )}

          {/* Hover Tooltip when closed */}
          {!isOpen && (
            <span className="absolute right-16 px-3 py-1.5 text-xs font-medium text-white bg-slate-900/90 rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-md">
              Ask AI Assistant
            </span>
          )}
        </button>
      </div>

      {/* Floating Chat Modal Panel */}
      {isOpen && (
        <div
          className={`fixed z-50 bg-white rounded-2xl shadow-2xl border border-slate-200/90 flex flex-col overflow-hidden transition-all duration-200 ${
            isExpanded
              ? 'inset-4 sm:inset-8 sm:bottom-24 max-w-5xl mx-auto'
              : 'bottom-24 right-4 sm:right-6 w-[calc(100vw-2rem)] sm:w-[420px] h-[600px] max-h-[calc(100vh-7.5rem)]'
          }`}
        >
          {/* Header */}
          <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
            <div className="flex items-center space-x-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-1.5">
                  <h3 className="text-sm font-semibold text-white truncate">AI Study Assistant</h3>
                  <Badge variant="success" size="sm" className="bg-emerald-500/20 text-emerald-300 border-0 text-[10px] py-0 px-1.5">
                    Groq + Gemini
                  </Badge>
                </div>
                {/* Conversation Selector */}
                <div className="relative">
                  <button
                    onClick={() => setConvoDropdownOpen(!convoDropdownOpen)}
                    className="flex items-center space-x-1 text-[11px] text-slate-300 hover:text-white transition truncate max-w-[180px]"
                  >
                    <span className="truncate">
                      {conversations.find((c) => c._id === currentConvoId)?.title || 'Current Conversation'}
                    </span>
                    <ChevronDown className="w-3 h-3 shrink-0" />
                  </button>

                  {/* Conversations Dropdown */}
                  {convoDropdownOpen && (
                    <div className="absolute top-full left-0 mt-1 w-60 bg-slate-800 text-white border border-slate-700 rounded-xl shadow-xl z-50 py-1 text-xs max-h-56 overflow-y-auto">
                      <div className="px-3 py-1.5 font-semibold text-slate-400 border-b border-slate-700/60 flex items-center justify-between">
                        <span>Recent Chats</span>
                        <button
                          onClick={startNewChat}
                          className="text-indigo-400 hover:text-indigo-300 flex items-center space-x-0.5"
                        >
                          <Plus className="w-3 h-3" />
                          <span>New</span>
                        </button>
                      </div>
                      {conversations.length === 0 ? (
                        <div className="px-3 py-2 text-slate-400 text-center">No chats yet</div>
                      ) : (
                        conversations.map((c) => (
                          <div
                            key={c._id}
                            onClick={() => loadConversation(c._id)}
                            className={`px-3 py-2 flex items-center justify-between hover:bg-slate-700/60 cursor-pointer ${
                              c._id === currentConvoId ? 'bg-indigo-900/40 text-indigo-300 font-medium' : 'text-slate-200'
                            }`}
                          >
                            <span className="truncate pr-2">{c.title || 'Untitled Chat'}</span>
                            <button
                              onClick={(e) => handleDeleteConversation(c._id, e)}
                              className="text-slate-400 hover:text-rose-400 p-0.5 rounded"
                              title="Delete"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Header Action Buttons */}
            <div className="flex items-center space-x-1 text-slate-400">
              <button
                onClick={startNewChat}
                title="New Chat"
                className="p-1.5 hover:text-white hover:bg-slate-800 rounded-lg transition"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                title={isExpanded ? 'Collapse' : 'Expand'}
                className="p-1.5 hover:text-white hover:bg-slate-800 rounded-lg transition hidden sm:block"
              >
                {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                title="Close"
                className="p-1.5 hover:text-white hover:bg-slate-800 rounded-lg transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Context Selector Bar */}
          <div className="px-3 py-1.5 bg-slate-100/90 border-b border-slate-200/80 flex items-center justify-between text-xs text-slate-600 shrink-0">
            {activeContext ? (
              <div className="flex items-center space-x-1.5 truncate max-w-[85%]">
                <Badge variant="indigo" size="sm" className="truncate max-w-[280px] flex items-center space-x-1">
                  <BookOpen className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    {activeContext.subjectName} &gt; {activeContext.topicName}
                  </span>
                </Badge>
                <button
                  onClick={() => setActiveContext(null)}
                  className="text-slate-400 hover:text-slate-700 p-0.5 rounded"
                  title="Remove context"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setContextModalOpen(true)}
                className="flex items-center space-x-1 text-slate-600 hover:text-indigo-600 font-medium transition"
              >
                <Layers className="w-3.5 h-3.5 text-indigo-500" />
                <span>+ Attach Topic Context</span>
              </button>
            )}

            {/* Explanation Level Pill */}
            <select
              value={explanationLevel}
              onChange={(e) => setExplanationLevel(e.target.value)}
              className="text-[11px] bg-transparent text-slate-700 border-none focus:ring-0 cursor-pointer font-medium"
              title="Explanation Depth"
            >
              <option value="Simple">Simple</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced (Exam)</option>
            </select>
          </div>

          {/* Messages Area */}
          <div className="flex-1 p-3 sm:p-4 overflow-y-auto space-y-3.5 bg-slate-50/60">
            {messages.length === 0 ? (
              <div className="py-6 px-2 text-center">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-3">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-semibold text-slate-800 mb-1">How can I help your studies?</h4>
                <p className="text-xs text-slate-500 mb-4 max-w-xs mx-auto">
                  Ask questions about any engineering topic, request formulas, derivations, or practice problems.
                </p>

                {/* Quick Prompts */}
                <div className="space-y-1.5 text-left">
                  {quickPrompts.map((prompt, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(prompt)}
                      className="w-full text-left p-2.5 rounded-xl bg-white hover:bg-indigo-50/70 border border-slate-200/80 hover:border-indigo-200 text-xs text-slate-700 hover:text-indigo-900 transition flex items-center justify-between group shadow-2xs"
                    >
                      <span className="truncate pr-2">{prompt}</span>
                      <Send className="w-3 h-3 text-slate-400 group-hover:text-indigo-600 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={idx}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'} group`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl p-3 text-xs leading-relaxed ${
                        isUser
                          ? 'bg-indigo-600 text-white rounded-tr-xs shadow-sm shadow-indigo-600/20'
                          : msg.isError
                          ? 'bg-rose-50 text-rose-800 border border-rose-200 rounded-tl-xs'
                          : 'bg-white text-slate-800 border border-slate-200/80 rounded-tl-xs shadow-2xs'
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      ) : (
                        <div className="space-y-2">
                          <div className="prose prose-xs max-w-none prose-slate prose-p:leading-relaxed prose-pre:bg-slate-900 prose-pre:text-slate-100 prose-code:text-indigo-600 prose-headings:text-slate-900">
                            <ReactMarkdown>{msg.content}</ReactMarkdown>
                          </div>

                          <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                            <span className="flex items-center space-x-1">
                              {msg.fallbackUsed ? (
                                <Badge variant="warning" size="sm" className="text-[9px] py-0 px-1">
                                  Fallback Gemini
                                </Badge>
                              ) : (
                                <span>Groq Fast Engine</span>
                              )}
                            </span>
                            <button
                              onClick={() => copyToClipboard(msg.content, idx)}
                              className="hover:text-slate-700 flex items-center space-x-1 transition"
                              title="Copy response"
                            >
                              {copiedIdx === idx ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span className="text-emerald-600">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-200/80 rounded-2xl rounded-tl-xs p-3 text-xs flex items-center space-x-2 text-slate-500 shadow-2xs">
                  <LoadingSpinner size="sm" />
                  <span className="animate-pulse">Thinking & synthesizing response...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Footer */}
          <div className="p-2.5 sm:p-3 bg-white border-t border-slate-200/80 shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center space-x-1.5"
            >
              <button
                type="button"
                onClick={() => setContextModalOpen(true)}
                title="Attach Topic Context"
                className={`p-2 rounded-xl border transition ${
                  activeContext
                    ? 'border-indigo-400 bg-indigo-50 text-indigo-600'
                    : 'border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <Layers className="w-4 h-4" />
              </button>

              <input
                ref={inputRef}
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder={
                  activeContext
                    ? `Ask about ${activeContext.topicName}...`
                    : 'Ask about any concept, problem, formula...'
                }
                disabled={loading}
                className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1.5 focus:ring-indigo-500 focus:bg-white text-slate-900 placeholder:text-slate-400 disabled:opacity-60"
              />

              <button
                type="submit"
                disabled={!inputMessage.trim() || loading}
                className="p-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 disabled:hover:bg-indigo-600 transition shadow-2xs shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Context Selector Modal */}
      <ContextSelectorModal
        isOpen={contextModalOpen}
        onClose={() => setContextModalOpen(false)}
        currentContext={activeContext}
        onSelectTopic={(ctx) => {
          setActiveContext(ctx);
          setContextModalOpen(false);
          setInputMessage(`Can you explain ${ctx.topicName} in detail with key formulas and practical applications?`);
        }}
      />
    </>
  );
};

export default FloatingAIAssistant;
