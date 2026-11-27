import React, { useState, useEffect, useCallback, useRef } from 'react';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import TracePanel from './components/TracePanel';
import UploadModal from './components/UploadModal';
import LoginScreen from './components/LoginScreen';
import AdminPanel from './components/AdminPanel';
import {
  checkBackendHealth,
  sendChatQuestionStream,
  fetchThreadsList,
  fetchThreadState,
  deleteThreadApi,
  verifyAuthApi,
} from './api';

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('it_support_token') || '');
  const [userRole, setUserRole] = useState(() => localStorage.getItem('it_support_role') || '');
  const [authChecked, setAuthChecked] = useState(false);

  const [threadId, setThreadId] = useState(() => {
    return localStorage.getItem('it_support_thread_id') || crypto.randomUUID();
  });

  const [threads, setThreads] = useState(() => {
    const saved = localStorage.getItem('it_support_threads');
    if (saved) { try { return JSON.parse(saved); } catch (e) { return []; } }
    return [];
  });

  const [threadCache, setThreadCache] = useState(() => {
    const saved = localStorage.getItem('it_support_thread_cache');
    if (saved) { try { return JSON.parse(saved); } catch (e) { return {}; } }
    return {};
  });

  const [messages, setMessages] = useState(() => {
    const saved = localStorage.getItem('it_support_messages');
    if (saved) { try { return JSON.parse(saved); } catch (e) { return []; } }
    return [];
  });

  const [traceItems, setTraceItems] = useState([]);
  const [sourceUsed, setSourceUsed] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isTraceOpen, setIsTraceOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [backendStatus, setBackendStatus] = useState({ status: 'checking', service: '', persistence: 'checking' });

  const threadIdRef = useRef(threadId);
  threadIdRef.current = threadId;
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  useEffect(() => {
    if (!token) { setAuthChecked(true); return; }
    verifyAuthApi()
      .then((data) => {
        if (data && data.valid) {
          setUserRole(data.role);
          localStorage.setItem('it_support_role', data.role);
        } else {
          handleLogout();
        }
      })
      .catch(() => {
        handleLogout();
      })
      .finally(() => {
        setAuthChecked(true);
      });
  }, []);

  const handleLogin = (newToken, role) => {
    setToken(newToken);
    setUserRole(role);
    localStorage.setItem('it_support_token', newToken);
    localStorage.setItem('it_support_role', role);
  };

  const handleLogout = () => {
    setToken('');
    setUserRole('');
    localStorage.removeItem('it_support_token');
    localStorage.removeItem('it_support_role');
    setMessages([]);
    setThreads([]);
  };

  useEffect(() => {
    const isAnyStreaming = messages.some((m) => m.isStreaming);
    if (!isAnyStreaming) {
      localStorage.setItem('it_support_messages', JSON.stringify(messages));
      if (threadId) {
        setThreadCache((prev) => {
          const next = { ...prev, [threadId]: messages };
          localStorage.setItem('it_support_thread_cache', JSON.stringify(next));
          return next;
        });
      }
    }
  }, [messages, threadId]);

  useEffect(() => {
    if (threadId) localStorage.setItem('it_support_thread_id', threadId);
  }, [threadId]);

  useEffect(() => {
    localStorage.setItem('it_support_threads', JSON.stringify(threads));
  }, [threads]);

  const loadThreads = useCallback(async () => {
    try {
      const data = await fetchThreadsList(30);
      if (data && Array.isArray(data.items)) {
        setThreads((prev) => {
          const map = new Map();
          for (const item of data.items) map.set(item.thread_id, item);
          for (const item of prev) { if (!map.has(item.thread_id)) map.set(item.thread_id, item); }
          return Array.from(map.values()).sort((a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0));
        });
      }
    } catch (e) {
      if (e.message === 'AUTH_EXPIRED') handleLogout();
    }
  }, []);

  const pingHealth = useCallback(async () => {
    try {
      const data = await checkBackendHealth();
      setBackendStatus({ status: 'ok', service: data.service, persistence: data.persistence || 'unspecified' });
      if (token) loadThreads();
    } catch (err) {
      setBackendStatus({ status: 'offline', service: '', persistence: 'offline' });
    }
  }, [loadThreads, token]);

  useEffect(() => {
    pingHealth();
    const interval = setInterval(pingHealth, 25000);
    return () => clearInterval(interval);
  }, [pingHealth]);

  const handleSelectThread = async (selectedId) => {
    if (selectedId === threadIdRef.current) return;
    const currentTid = threadIdRef.current;
    const currentMsgs = messagesRef.current;
    setThreadCache((prev) => {
      const updated = { ...prev, [currentTid]: currentMsgs };
      localStorage.setItem('it_support_thread_cache', JSON.stringify(updated));
      return updated;
    });
    setThreadId(selectedId);
    setTraceItems([]);
    setSourceUsed('');
    const cached = threadCache[selectedId];
    if (cached && cached.length > 0) { setMessages(cached); } else { setMessages([]); }
    try {
      const stateData = await fetchThreadState(selectedId);
      if (stateData && stateData.state && Array.isArray(stateData.state.messages)) {
        const mapped = stateData.state.messages.map((m) => ({
          role: m.role === 'user' ? 'user' : 'assistant',
          text: m.content,
          timestamp: new Date().toISOString(),
        }));
        if (mapped.length > 0) {
          setMessages(mapped);
          setThreadCache((prev) => ({ ...prev, [selectedId]: mapped }));
        }
      }
    } catch (err) {
      if (err.message === 'AUTH_EXPIRED') handleLogout();
    }
  };

  const handleClearChat = () => {
    const currentTid = threadIdRef.current;
    const currentMsgs = messagesRef.current;
    if (currentTid && currentMsgs.length > 0) setThreadCache((prev) => ({ ...prev, [currentTid]: currentMsgs }));
    const newTid = crypto.randomUUID();
    setThreadId(newTid);
    setMessages([]);
    setTraceItems([]);
    setSourceUsed('');
    localStorage.setItem('it_support_thread_id', newTid);
    localStorage.removeItem('it_support_messages');
  };

  const handleDeleteThread = async (delId) => {
    await deleteThreadApi(delId);
    setThreads((prev) => prev.filter((t) => t.thread_id !== delId));
    setThreadCache((prev) => {
      const next = { ...prev };
      delete next[delId];
      localStorage.setItem('it_support_thread_cache', JSON.stringify(next));
      return next;
    });
    if (delId === threadIdRef.current) handleClearChat();
  };

  const handleSendMessage = async (question) => {
    const activeTid = threadIdRef.current;
    const userMessage = { role: 'user', text: question, timestamp: new Date().toISOString() };
    const assistantPlaceholder = {
      role: 'assistant', text: '', source: '', trace: [], citations: [],
      thread_id: activeTid, timestamp: new Date().toISOString(), isStreaming: true,
    };
    setMessages((prev) => [...prev, userMessage, assistantPlaceholder]);
    setIsLoading(true);
    setTraceItems(['Initiating LangGraph Agentic RAG workflow...']);
    setSourceUsed('');
    setThreads((prev) => {
      const exists = prev.find((t) => t.thread_id === activeTid);
      const now = new Date().toISOString();
      if (!exists) {
        const cleanTitle = question.length > 50 ? question.slice(0, 50) + '...' : question;
        return [{ thread_id: activeTid, title: cleanTitle, created_at: now, updated_at: now }, ...prev];
      }
      return prev.map((t) => t.thread_id === activeTid ? { ...t, updated_at: now } : t);
    });
    try {
      await sendChatQuestionStream(question, activeTid, {
        onToken: (token) => {
          setMessages((prev) => {
            if (prev.length === 0) return prev;
            const last = prev[prev.length - 1];
            if (last && last.role === 'assistant') {
              return [...prev.slice(0, -1), { ...last, text: last.text + token, isStreaming: true }];
            }
            return prev;
          });
        },
        onTrace: (step) => {
          setTraceItems((prev) => prev.includes(step) ? prev : [...prev, step]);
        },
        onDone: (result) => {
          if (result.thread_id && result.thread_id !== activeTid) setThreadId(result.thread_id);
          setMessages((prev) => {
            if (prev.length === 0) return prev;
            const last = prev[prev.length - 1];
            if (last && last.role === 'assistant') {
              return [...prev.slice(0, -1), {
                ...last,
                text: result.answer || last.text,
                source: result.source_used,
                trace: result.trace || [],
                citations: result.citations || [],
                isStreaming: false,
                blocked: result.blocked || false,
              }];
            }
            return prev;
          });
          setSourceUsed(result.source_used || '');
          if (result.trace) setTraceItems(result.trace);
          setIsLoading(false);
          loadThreads();
        },
        onError: (err) => {
          if (err.message === 'AUTH_EXPIRED') { handleLogout(); return; }
          setMessages((prev) => {
            if (prev.length === 0) return prev;
            const last = prev[prev.length - 1];
            if (last && last.role === 'assistant') {
              return [...prev.slice(0, -1), {
                ...last,
                text: `### Unable to complete request\n\n**Error:** ${err.message || 'Stream interrupted.'}`,
                source: 'Error', isStreaming: false,
              }];
            }
            return prev;
          });
          setIsLoading(false);
        },
      });
    } catch (err) {
      if (err.message === 'AUTH_EXPIRED') { handleLogout(); return; }
      setMessages((prev) => {
        if (prev.length === 0) return prev;
        const last = prev[prev.length - 1];
        if (last && last.role === 'assistant') {
          return [...prev.slice(0, -1), {
            ...last,
            text: `### Unable to complete request\n\n**Error:** ${err.message || 'Unable to connect to backend agent.'}`,
            source: 'Error', isStreaming: false,
          }];
        }
        return prev;
      });
      setTraceItems(['Workflow interrupted with error.']);
      setSourceUsed('Error');
      setIsLoading(false);
    }
  };

  if (!authChecked) {
    return (
      <div className="app-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span className="pulse-dots"><span /><span /><span /></span>
      </div>
    );
  }

  if (!token) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <div className="app-container">
      <Sidebar
        backendStatus={backendStatus}
        onOpenUpload={() => setIsUploadOpen(true)}
        onClearChat={handleClearChat}
        onRefreshHealth={pingHealth}
        threads={threads}
        currentThreadId={threadId}
        onSelectThread={handleSelectThread}
        onDeleteThread={handleDeleteThread}
        isOpen={isSidebarOpen}
        onCloseMobile={() => setIsSidebarOpen(false)}
        isLoading={isLoading}
        userRole={userRole}
        onOpenAdmin={() => setIsAdminOpen(true)}
        onLogout={handleLogout}
      />

      <ChatArea
        messages={messages}
        isLoading={isLoading}
        onSendMessage={handleSendMessage}
        isTraceOpen={isTraceOpen}
        onToggleTrace={() => setIsTraceOpen(!isTraceOpen)}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        onClearChat={handleClearChat}
        userRole={userRole}
      />

      <TracePanel
        isOpen={isTraceOpen}
        onClose={() => setIsTraceOpen(false)}
        traceItems={traceItems}
        sourceUsed={sourceUsed}
        isLoading={isLoading}
      />

      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        userRole={userRole}
      />

      <AdminPanel
        isOpen={isAdminOpen}
        token={token}
        onClose={() => setIsAdminOpen(false)}
      />
    </div>
  );
}
