import React, { useState } from 'react';
import { ActivityIcon, XIcon, CopyIcon, CheckIcon, DatabaseIcon, GlobeIcon } from './Icons';

export default function TracePanel({
  isOpen,
  onClose,
  traceItems = [],
  sourceUsed,
  isLoading,
}) {
  const [copied, setCopied] = useState(false);

  const handleCopyTrace = () => {
    if (!traceItems || traceItems.length === 0) return;
    navigator.clipboard.writeText(traceItems.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <aside className={`trace-drawer ${isOpen ? 'open' : 'closed'}`}>
      <div className="trace-drawer-head">
        <div className="trace-drawer-title">
          <ActivityIcon className="w-4 h-4" />
          <span>Execution Trace</span>
        </div>
        <div className="trace-drawer-head-actions">
          {traceItems && traceItems.length > 0 && (
            <button className="btn-icon-subtle" onClick={handleCopyTrace} title="Copy trace">
              {copied ? <CheckIcon className="w-3.5 h-3.5" /> : <CopyIcon className="w-3.5 h-3.5" />}
            </button>
          )}
          <button className="btn-icon-subtle" onClick={onClose} title="Close trace">
            <XIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="trace-drawer-content">
        {traceItems && traceItems.length > 0 ? (
          <div className="trace-timeline">
            {traceItems.map((item, idx) => (
              <div key={idx} className="trace-node">
                <div className="trace-node-bullet">
                  <span className="bullet-num">{idx + 1}</span>
                </div>
                <div className="trace-node-body">
                  <span className="trace-node-text">{item}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="trace-empty-quiet">
            {isLoading ? (
              <div className="thinking-minimal" style={{ margin: 'auto' }}>
                <div className="pulse-dots">
                  <span />
                  <span />
                  <span />
                </div>
                <span>Executing LangGraph graph...</span>
              </div>
            ) : (
              <span>No trace available yet. Submit a query to inspect agent steps.</span>
            )}
          </div>
        )}

        <div className="trace-drawer-bottom">
          <span className="trace-bottom-label">Grounding Source</span>
          <div className="trace-bottom-value">
            {sourceUsed && sourceUsed.toLowerCase().includes('web') ? (
              <GlobeIcon className="w-3.5 h-3.5" style={{ color: '#38bdf8' }} />
            ) : (
              <DatabaseIcon className="w-3.5 h-3.5" style={{ color: '#34d399' }} />
            )}
            <span>{sourceUsed || (isLoading ? 'Evaluating...' : '—')}</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
