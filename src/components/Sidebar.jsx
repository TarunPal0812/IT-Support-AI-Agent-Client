import React from 'react';
import {
  SparklesIcon,
  UploadCloudIcon,
  RefreshCwIcon,
  PlusIcon,
  MessageSquareIcon,
  TrashIcon,
  XIcon,
  ShieldIcon,
  LogOutIcon,
} from './Icons';

export default function Sidebar({
  backendStatus,
  onOpenUpload,
  onClearChat,
  onRefreshHealth,
  threads = [],
  currentThreadId,
  onSelectThread,
  onDeleteThread,
  isOpen = true,
  onCloseMobile,
  userRole = 'user',
  onOpenAdmin,
  onLogout,
}) {
  return (
    <aside className={`sidebar ${isOpen ? 'open' : 'closed'}`}>
      <div className="sidebar-top">
        <div className="sidebar-brand-row">
          <div className="brand-badge-row">
            <div className="brand-dot-logo">
              <SparklesIcon className="w-4 h-4" />
            </div>
            <div className="brand-text-col">
              <span className="brand-name">IT Support</span>
              <span className="brand-role-pill">{userRole}</span>
            </div>
          </div>
          {onCloseMobile && (
            <button className="btn-sidebar-close" onClick={onCloseMobile}>
              <XIcon className="w-4 h-4" />
            </button>
          )}
        </div>

        <button className="btn-new-chat" onClick={onClearChat}>
          <PlusIcon className="w-4 h-4" />
          <span>New Chat</span>
        </button>

        <div className="sidebar-history-container">
          <span className="history-heading">Recent</span>
          <div className="history-list">
            {threads && threads.length > 0 ? (
              threads.map((thread) => {
                const isActive = thread.thread_id === currentThreadId;
                return (
                  <div
                    key={thread.thread_id}
                    className={`history-thread-item ${isActive ? 'active' : ''}`}
                  >
                    <button
                      className="history-pill-btn"
                      onClick={() => onSelectThread && onSelectThread(thread.thread_id)}
                      title={thread.title}
                    >
                      <MessageSquareIcon className="w-3.5 h-3.5 history-pill-icon" />
                      <span className="history-pill-title">{thread.title}</span>
                    </button>
                    {onDeleteThread && (
                      <button
                        className="btn-delete-thread"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteThread(thread.thread_id);
                        }}
                        title="Delete conversation"
                      >
                        <TrashIcon className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="history-empty-text">No previous conversations</div>
            )}
          </div>
        </div>
      </div>

      <div className="sidebar-bottom">
        {userRole === 'admin' && onOpenAdmin && (
          <button className="btn-admin-queue" onClick={onOpenAdmin}>
            <ShieldIcon className="w-4 h-4" />
            <span>Document Review Queue</span>
          </button>
        )}

        <button className="btn-add-doc" onClick={onOpenUpload}>
          <UploadCloudIcon className="w-4 h-4" />
          <span>{userRole === 'admin' ? 'Add Knowledge Document' : 'Submit Document (Review)'}</span>
        </button>

        <div className="sidebar-status-bar">
          <div className="status-indicator-dot-wrap">
            <span
              className={`status-dot ${
                backendStatus.status === 'ok' ? 'online' : 'offline'
              }`}
            />
            <span className="status-mode-text">
              {backendStatus.status === 'ok'
                ? backendStatus.persistence === 'postgres'
                  ? 'PG Connected'
                  : 'API Online'
                : 'Offline'}
            </span>
          </div>
          <div className="sidebar-status-actions">
            <button
              onClick={onRefreshHealth}
              title="Refresh connection status"
              className="btn-status-ping"
            >
              <RefreshCwIcon className="w-3 h-3" />
            </button>
            {onLogout && (
              <button
                onClick={onLogout}
                title="Sign out"
                className="btn-logout"
              >
                <LogOutIcon className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
