import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bot,
  Send,
  Sparkles,
  BookOpen,
  Copy,
  Check,
  RefreshCw,
  Plus,
  MessageSquare,
  Trash2,
  Paperclip,
  X,
  Layers,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import api from '../api/client.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import Badge from '../components/common/Badge.jsx';
import ContextSelectorModal from '../components/ai/ContextSelectorModal.jsx';

export const AIAssistant = () => {
  const [searchParams] = useSearchParams();
  const [conversations, setConversations] = useState([]);
  const [currentConvoId, setCurrentConvoId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);

  // Settings
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [explanationLevel, setExplanationLevel] = useState('Intermediate');
  const [responseStyle, setResponseStyle] = useState('Detailed Explanation');

  // Hierarchical Context State
  const [contextModalOpen, setContextModalOpen] = useState(false);
  const [activeContext, setActiveContext] = useState(null);

  const messagesEndRef = useRef(null);

  // Read URL query parameters for incoming topic context
  useEffect(() => {
    const urlSubjectId = searchParams.get('subjectId');
    const urlSubjectName = searchParams.get('subjectName');
    const urlChapterId = searchParams.get('chapterId');
    const urlChapterName = searchParams.get('chapterName');
    const urlTopicId = searchParams.get('topicId');
    const urlTopicName = searchParams.get('topicName');

    if (urlTopicId && urlTopicName) {
      setActiveContext({
        subjectId: urlSubjectId || '',
        subjectName: urlSubjectName || 'Subject',
        chapterId: urlChapterId || '',
        chapterName: urlChapterName || 'Chapter',
        topicId: urlTopicId,
        topicName: urlTopicName,
      });
      setInputMessage(`Can you explain ${urlTopicName} in detail with key formulas and real-world examples?`);
    }
  }, [searchParams]);

  // Load initial conversations & subjects
  useEffect(() => {
    const fetchInit = async () => {
      try {
        const [convRes, subRes] = await Promise.all([
          api.get('/ai/conversations'),
          api.get('/subjects'),
        ]);
        setConversations(convRes.data || []);
        setSubjects(subRes.data || []);

        if (convRes.data && convRes.data.length > 0) {
          loadConversation(convRes.data[0]._id);
        } else {
          startNewChat();
        }
      } catch (e) {
        console.error(e);
      }
    };
    fetchInit();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const loadConversation = async (id) => {
    try {
      setLoading(true);
      const res = await api.get(`/ai/conversations/${id}`);
      setCurrentConvoId(id);
      setMessages(res.data?.messages || []);
      if (res.data?.explanationLevel) setExplanationLevel(res.data.explanationLevel);
      if (res.data?.responseStyle) setResponseStyle(res.data.responseStyle);
      if (res.data?.subjectId) setSelectedSubject(res.data.subjectId._id || res.data.subjectId);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const startNewChat = () => {
    setCurrentConvoId(null);
    setMessages([
      {
        role: 'assistant',
        content: `👋 Hi! I'm your **AI Academic Study Assistant**.\n\nAsk me any concept explanation, step-by-step problem solution, or practice exam questions. Click the **\`+\` button** below to ground my answers in your exact curriculum topics!`,
        createdAt: new Date(),
      },
    ]);
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    if (!inputMessage.trim() || loading) return;

    const userText = inputMessage;
    setInputMessage('');

    // Append user message immediately
    const updatedMessages = [...messages, { role: 'user', content: userText, createdAt: new Date() }];
    setMessages(updatedMessages);
    setLoading(true);

    try {
      const res = await api.post('/ai/chat', {
        message: userText,
        conversationId: currentConvoId || undefined,
        subjectId: activeContext?.subjectId || selectedSubject || undefined,
        chapterId: activeContext?.chapterId || undefined,
        topicId: activeContext?.topicId || undefined,
        explanationLevel,
        responseStyle,
      });

      if (res.conversationId) setCurrentConvoId(res.conversationId);
      setMessages(res.messages || [...updatedMessages, { role: 'assistant', content: res.reply, citations: res.citations }]);

      // Refresh conversations list
      const convRes = await api.get('/ai/conversations');
      setConversations(convRes.data || []);
    } catch (err) {
      setMessages([
        ...updatedMessages,
        {
          role: 'assistant',
          content: `⚠️ **AI Service Notice:** ${err.message}\n\nPlease verify that your \`GROQ_API_KEY\` or \`GEMINI_API_KEY\` is configured in \`backend/.env\`.`,
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const handleDeleteConversation = async (id, e) => {
    e.stopPropagation();
    if (confirm('Delete this conversation?')) {
      try {
        await api.delete(`/ai/conversations/${id}`);
        setConversations(conversations.filter((c) => c._id !== id));
        if (currentConvoId === id) startNewChat();
      } catch (err) {
        console.error(err);
      }
    }
  };

  return (
    <div className="h-[calc(100vh-140px)] flex flex-col md:flex-row gap-4">
      {/* Sidebar / Conversation History */}
      <div className="w-full md:w-80 bg-white rounded-3xl border border-slate-100 shadow-sm flex flex-col overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Bot className="w-5 h-5 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-800">Study Chats</h2>
          </div>
          <button
            onClick={startNewChat}
            className="p-1.5 rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition"
            title="Start New Chat"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Conversations List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {conversations.length > 0 ? (
            conversations.map((conv) => (
              <div
                key={conv._id}
                onClick={() => loadConversation(conv._id)}
                className={`p-3 rounded-2xl cursor-pointer text-xs flex items-center justify-between transition group ${
                  currentConvoId === conv._id
                    ? 'bg-indigo-50/80 text-indigo-900 font-bold border border-indigo-100'
                    : 'hover:bg-slate-50 text-slate-600'
                }`}
              >
                <div className="flex items-center space-x-2.5 truncate">
                  <MessageSquare className="w-3.5 h-3.5 opacity-60 flex-shrink-0" />
                  <span className="truncate">{conv.title || 'Academic Discussion'}</span>
                </div>
                <button
                  onClick={(e) => handleDeleteConversation(conv._id, e)}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:text-rose-600 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-400 text-center py-8 italic">No previous chats</p>
          )}
        </div>

        {/* Learning Preferences */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Academic Subject
            </label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-200 bg-white p-2 font-medium"
            >
              <option value="">-- General Knowledge --</option>
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Level
              </label>
              <select
                value={explanationLevel}
                onChange={(e) => setExplanationLevel(e.target.value)}
                className="w-full text-xs rounded-xl border border-slate-200 bg-white p-2 font-medium"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Format
              </label>
              <select
                value={responseStyle}
                onChange={(e) => setResponseStyle(e.target.value)}
                className="w-full text-xs rounded-xl border border-slate-200 bg-white p-2 font-medium"
              >
                <option value="Detailed Explanation">Detailed</option>
                <option value="Step-by-Step Solution">Step-by-Step</option>
                <option value="Explain Simply">Simple / Analogy</option>
                <option value="Practice Questions">Practice Qs</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Main Chat Stream */}
      <div className="flex-1 bg-white rounded-3xl border border-slate-100 shadow-sm flex flex-col overflow-hidden relative">
        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={idx}
                className={`flex items-start space-x-3 ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 text-white font-bold text-xs shadow-sm ${
                    isUser
                      ? 'bg-slate-800'
                      : msg.isError
                      ? 'bg-rose-600'
                      : 'bg-gradient-to-tr from-indigo-600 to-indigo-500'
                  }`}
                >
                  {isUser ? 'You' : <Bot className="w-4 h-4" />}
                </div>

                <div
                  className={`relative max-w-2xl rounded-2xl p-4 text-sm leading-relaxed shadow-sm ${
                    isUser
                      ? 'bg-indigo-600 text-white rounded-tr-none'
                      : 'bg-slate-50 border border-slate-100 text-slate-800 rounded-tl-none'
                  }`}
                >
                  {isUser ? (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <div className="prose prose-sm max-w-none text-slate-800">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  )}

                  {/* Citations if available */}
                  {msg.citations && msg.citations.length > 0 && (
                    <div className="mt-3 pt-2 border-t border-slate-200/60 text-[11px] text-slate-500 flex items-center space-x-1.5">
                      <span className="font-semibold text-indigo-600">Source:</span>
                      <span>{msg.citations.join(', ')}</span>
                    </div>
                  )}

                  {!isUser && (
                    <div className="mt-3 flex items-center justify-end space-x-2 text-slate-400">
                      <button
                        onClick={() => handleCopy(msg.content, idx)}
                        className="p-1 hover:text-slate-600 rounded transition"
                        title="Copy Response"
                      >
                        {copiedIdx === idx ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center flex-shrink-0 animate-pulse">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 text-xs text-slate-500 rounded-tl-none flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-indigo-600 animate-ping" />
                <span>AI Tutor is thinking and structuring response...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Active Context Chip Banner */}
        {activeContext && (
          <div className="px-4 py-2 bg-indigo-50/90 border-t border-indigo-100 flex items-center justify-between text-xs animate-fade-in">
            <div className="flex items-center space-x-2 truncate">
              <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse flex-shrink-0" />
              <span className="text-slate-500 font-medium">Curriculum Context:</span>
              <span className="text-indigo-800 font-bold bg-white px-2.5 py-0.5 rounded-lg border border-indigo-200/80 shadow-xs truncate">
                {activeContext.subjectName} &gt; {activeContext.chapterName} &gt; {activeContext.topicName}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveContext(null)}
              className="ml-2 text-slate-400 hover:text-rose-600 p-1 rounded-md hover:bg-rose-50 transition flex-shrink-0"
              title="Clear context and return to general off-syllabus mode"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Input Bar with Context Selector (+) Button */}
        <form onSubmit={handleSend} className="p-4 border-t border-slate-100 bg-white flex items-center space-x-2">
          {/* (+) Context Selector Button */}
          <button
            type="button"
            onClick={() => setContextModalOpen(true)}
            className="p-3 rounded-2xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/70 shadow-sm transition flex items-center justify-center"
            title="Attach Subject / Chapter / Topic Context (+)"
          >
            <Plus className="w-5 h-5" />
          </button>

          <input
            type="text"
            placeholder={
              activeContext
                ? `Ask anything about ${activeContext.topicName}...`
                : "Ask a question, request a step-by-step solution, or press '+' to ground in syllabus..."
            }
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            disabled={loading}
            className="flex-1 px-4 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
          />

          <button
            type="submit"
            disabled={!inputMessage.trim() || loading}
            className="p-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20 transition disabled:opacity-50"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>

      {/* Hierarchical Context Selector Modal */}
      <ContextSelectorModal
        isOpen={contextModalOpen}
        onClose={() => setContextModalOpen(false)}
        onSelectTopic={(ctx) => setActiveContext(ctx)}
        currentContext={activeContext}
      />
    </div>
  );
};

export default AIAssistant;
