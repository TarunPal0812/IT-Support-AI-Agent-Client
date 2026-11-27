import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckIcon,
  XIcon,
  FileTextIcon,
  ClockIcon,
  AlertCircleIcon,
  RefreshCwIcon,
  ChevronDownIcon,
} from './Icons';
import { fetchAdminDocuments, approveDocument, rejectDocument } from '../api';

function StatusBadge({ status }) {
  const map = {
    pending: { cls: 'badge-pending', label: 'Pending Review' },
    approved: { cls: 'badge-approved', label: 'Approved' },
    rejected: { cls: 'badge-rejected', label: 'Rejected' },
  };
  const { cls, label } = map[status] || { cls: '', label: status };
  return <span className={`doc-status-badge ${cls}`}>{label}</span>;
}

export default function AdminPanel({ isOpen, token, onClose }) {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);
  const [filterStatus, setFilterStatus] = useState('pending');
  const [rejectNote, setRejectNote] = useState({});
  const [expandedId, setExpandedId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAdminDocuments(token, filterStatus || null);
      setDocs(data.items || []);
    } catch (err) {
      setDocs([]);
    } finally {
      setLoading(false);
    }
  }, [token, filterStatus]);

  useEffect(() => {
    if (isOpen) load();
  }, [isOpen, load]);

  const handleApprove = async (id) => {
    setActionLoading(id + '_approve');
    try {
      await approveDocument(token, id, '');
      setFeedback({ type: 'success', msg: `Document #${id} approved and indexed into Pinecone.` });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err.message || 'Approval failed.' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (id) => {
    setActionLoading(id + '_reject');
    try {
      await rejectDocument(token, id, rejectNote[id] || '');
      setFeedback({ type: 'success', msg: `Document #${id} rejected and removed.` });
      setRejectNote((prev) => { const n = { ...prev }; delete n[id]; return n; });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err.message || 'Rejection failed.' });
    } finally {
      setActionLoading(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="admin-panel-overlay" onClick={onClose}>
      <div className="admin-panel-card" onClick={(e) => e.stopPropagation()}>
        <div className="admin-panel-head">
          <div className="admin-panel-title-row">
            <FileTextIcon className="w-5 h-5" />
            <span>Document Review Queue</span>
          </div>
          <div className="admin-panel-actions-row">
            <select
              className="admin-filter-select"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="">All</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
            <button className="btn-admin-refresh" onClick={load} title="Refresh">
              <RefreshCwIcon className="w-4 h-4" />
            </button>
            <button className="btn-modal-close" onClick={onClose}>
              <XIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {feedback && (
          <div className={`admin-feedback ${feedback.type}`}>
            {feedback.type === 'success' ? <CheckIcon className="w-4 h-4" /> : <AlertCircleIcon className="w-4 h-4" />}
            <span>{feedback.msg}</span>
            <button onClick={() => setFeedback(null)} className="btn-feedback-close"><XIcon className="w-3 h-3" /></button>
          </div>
        )}

        <div className="admin-doc-list">
          {loading ? (
            <div className="admin-loading">
              <span className="pulse-dots"><span /><span /><span /></span>
              <span>Loading documents…</span>
            </div>
          ) : docs.length === 0 ? (
            <div className="admin-empty">
              <ClockIcon className="w-8 h-8 admin-empty-icon" />
              <p>No documents in this queue.</p>
            </div>
          ) : (
            docs.map((doc) => (
              <div key={doc.id} className={`admin-doc-item ${expandedId === doc.id ? 'expanded' : ''}`}>
                <div className="admin-doc-header" onClick={() => setExpandedId(expandedId === doc.id ? null : doc.id)}>
                  <FileTextIcon className="w-4 h-4 admin-doc-icon" />
                  <div className="admin-doc-info">
                    <span className="admin-doc-name">{doc.filename}</span>
                    <span className="admin-doc-meta">
                      Submitted {new Date(doc.submitted_at).toLocaleString()} by {doc.uploaded_by}
                    </span>
                  </div>
                  <StatusBadge status={doc.status} />
                  <ChevronDownIcon className={`w-4 h-4 admin-chevron ${expandedId === doc.id ? 'open' : ''}`} />
                </div>

                {expandedId === doc.id && (
                  <div className="admin-doc-details">
                    {doc.review_note && (
                      <div className="admin-review-note">
                        <strong>Note:</strong> {doc.review_note}
                      </div>
                    )}
                    {doc.chunks_created != null && (
                      <div className="admin-chunks-info">{doc.chunks_created} chunks indexed into Pinecone</div>
                    )}
                    {doc.status === 'pending' && (
                      <div className="admin-doc-actions">
                        <input
                          type="text"
                          className="admin-note-input"
                          placeholder="Optional review note…"
                          value={rejectNote[doc.id] || ''}
                          onChange={(e) => setRejectNote((prev) => ({ ...prev, [doc.id]: e.target.value }))}
                        />
                        <div className="admin-action-btns">
                          <button
                            className="btn-admin-approve"
                            onClick={() => handleApprove(doc.id)}
                            disabled={actionLoading === doc.id + '_approve'}
                          >
                            {actionLoading === doc.id + '_approve' ? (
                              <span className="pulse-dots"><span /><span /><span /></span>
                            ) : (
                              <CheckIcon className="w-4 h-4" />
                            )}
                            Approve & Index
                          </button>
                          <button
                            className="btn-admin-reject"
                            onClick={() => handleReject(doc.id)}
                            disabled={actionLoading === doc.id + '_reject'}
                          >
                            {actionLoading === doc.id + '_reject' ? (
                              <span className="pulse-dots"><span /><span /><span /></span>
                            ) : (
                              <XIcon className="w-4 h-4" />
                            )}
                            Reject
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
