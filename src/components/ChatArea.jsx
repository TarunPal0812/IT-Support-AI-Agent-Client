import React, { useState, useRef, useEffect } from 'react';
import MarkdownRenderer from './MarkdownRenderer';
import {
  BotIcon,
  UserIcon,
  SendIcon,
  SparklesIcon,
  CopyIcon,
  CheckIcon,
  ActivityIcon,
  ExternalLinkIcon,
  DatabaseIcon,
  GlobeIcon,
  MenuIcon,
  TrashIcon,
} from './Icons';

export default function ChatArea({
  messages,
  isLoading,
  onSendMessage,
  isTraceOpen,
  onToggleTrace,
  onToggleSidebar,
  onClearChat,
}) {
  const [input, setInput] = useState('');
  const [copiedIndex, setCopiedIndex] = useState(null);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  const promptSuggestions = [
    'How do I connect to the company VPN?',
    'What is our password reset policy?',
    'How do I request a software license?',
    'Latest Microsoft Teams outage guidance',
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [messages, isLoading]);

  const handleCopy = (text, index) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    const query = input.trim();
    if (!query || isLoading) return;
    onSendMessage(query);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleTextareaChange = (e) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
  };

  return (
    <main className="main-chat-container">
      <header className="chat-topbar">
        <div className="topbar-left">
          {onToggleSidebar && (
            <button className="btn-icon-mobile" onClick={onToggleSidebar} title="Toggle sidebar">
              <MenuIcon className="w-4 h-4" />
            </button>
          )}
          <div className="topbar-brand">
            <span className="topbar-title">IT Support Copilot</span>
            <span className="topbar-pill">Agentic RAG</span>
          </div>
        </div>

        <div className="topbar-right">
          {messages.length > 0 && (
            <button className="btn-topbar-action" onClick={onClearChat} title="Clear conversation">
              <TrashIcon className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
          <button
            className={`btn-topbar-trace ${isTraceOpen ? 'active' : ''}`}
            onClick={onToggleTrace}
            title={isTraceOpen ? 'Close execution trace' : 'Open execution trace'}
          >
            <ActivityIcon className="w-3.5 h-3.5" />
            <span>{isTraceOpen ? 'Hide Trace' : 'Trace'}</span>
          </button>
        </div>
      </header>

      <section className="chat-scroll-area">
        {messages.length === 0 ? (
          <div className="minimal-empty-state">
            <div className="empty-sparkle-icon">
              <SparklesIcon className="w-6 h-6" />
            </div>
            <h2 className="empty-title">What can I help you resolve?</h2>
            <p className="empty-subtitle">
              Ask any IT support question. Answers are grounded in company handbooks first, with web verification when needed.
            </p>

            <div className="quick-suggestions-grid">
              {promptSuggestions.map((prompt, idx) => (
                <button
                  key={idx}
                  className="quick-suggestion-chip"
                  onClick={() => onSendMessage(prompt)}
                >
                  <span>{prompt}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="messages-flow">
            {messages.map((msg, index) => (
              <div key={index} className={`message-item ${msg.role}`}>
                <div className="message-avatar">
                  {msg.role === 'user' ? (
                    <UserIcon className="w-4 h-4" />
                  ) : (
                    <BotIcon className="w-4 h-4" />
                  )}
                </div>

                <div className="message-content-wrapper">
                  <div className="message-bubble">
                    {msg.role === 'assistant' ? (
                      <>
                        <MarkdownRenderer content={msg.text} />
                        {msg.isStreaming && (
                          <span className="streaming-cursor">▋</span>
                        )}
                      </>
                    ) : (
                      <div className="user-plain-text">{msg.text}</div>
                    )}
                  </div>

                  {msg.role === 'assistant' && !msg.isStreaming && msg.text && (
                    <div className="message-footer-row">
                      {msg.source && (
                        <span
                          className={`source-chip ${
                            msg.source.toLowerCase().includes('kb') ||
                            msg.source.toLowerCase().includes('company')
                              ? 'kb'
                              : msg.source.toLowerCase().includes('web')
                              ? 'web'
                              : 'direct'
                          }`}
                        >
                          {msg.source.toLowerCase().includes('web') ? (
                            <GlobeIcon className="w-3 h-3" />
                          ) : (
                            <DatabaseIcon className="w-3 h-3" />
                          )}
                          <span>
                            {msg.source.toLowerCase().includes('kb') || msg.source.toLowerCase().includes('company')
                              ? 'Private KB'
                              : msg.source.toLowerCase().includes('web')
                              ? 'Web Search'
                              : msg.source}
                          </span>
                        </span>
                      )}

                      {msg.citations && msg.citations.length > 0 && (
                        <div className="citations-inline">
                          {msg.citations.map((cite, cIdx) => (
                            <span key={cIdx} className="citation-chip">
                              {cite.url ? (
                                <a
                                  href={cite.url}
                                  target="_blank"
                                  rel="noreferrer noopener"
                                  className="citation-link"
                                >
                                  <span>{cite.title || cite.url}</span>
                                  <ExternalLinkIcon className="w-2.5 h-2.5" />
                                </a>
                              ) : (
                                <span>{cite.title || 'Handbook'}</span>
                              )}
                            </span>
                          ))}
                        </div>
                      )}

                      <button
                        className="btn-msg-copy"
                        onClick={() => handleCopy(msg.text, index)}
                        title="Copy answer"
                      >
                        {copiedIndex === index ? (
                          <>
                            <CheckIcon className="w-3 h-3" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <CopyIcon className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isLoading && (!messages[messages.length - 1] || messages[messages.length - 1]?.text === '') && (
              <div className="message-item assistant">
                <div className="message-avatar">
                  <BotIcon className="w-4 h-4" />
                </div>
                <div className="message-content-wrapper">
                  <div className="thinking-minimal">
                    <div className="pulse-dots">
                      <span />
                      <span />
                      <span />
                    </div>
                    <span>Evaluating query & knowledge base...</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </section>

      <footer className="chat-composer-container">
        <form onSubmit={handleSubmit} className="composer-pill-box">
          <textarea
            ref={textareaRef}
            className="composer-input"
            rows="1"
            placeholder="Ask an IT support question..."
            value={input}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
          />
          <button
            type="submit"
            className="composer-send-arrow"
            disabled={!input.trim() || isLoading}
            title="Send"
          >
            <SendIcon className="w-4 h-4" />
          </button>
        </form>
        <div className="composer-sub-hint">
          Enter to send • Shift + Enter for new line
        </div>
      </footer>
    </main>
  );
}
