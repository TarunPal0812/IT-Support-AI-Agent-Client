import React, { useState, useEffect } from 'react';
import { XIcon, UploadCloudIcon, CheckIcon, AlertCircleIcon, EyeIcon, EyeOffIcon, FileTextIcon, ShieldIcon } from './Icons';
import { uploadDocument, submitDocumentForReview } from '../api';

export default function UploadModal({ isOpen, onClose, userRole = 'user' }) {
  const [adminKey, setAdminKey] = useState(
    () => localStorage.getItem('it_support_admin_key') || ''
  );
  const [showKey, setShowKey] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [submitterNotes, setSubmitterNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    if (adminKey) {
      localStorage.setItem('it_support_admin_key', adminKey);
    }
  }, [adminKey]);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const f = e.target.files[0];
      const ext = f.name.split('.').pop().toLowerCase();
      if (!['pdf', 'txt', 'md'].includes(ext)) {
        setStatus({ type: 'error', message: 'Only .pdf, .txt, and .md formats are supported.' });
        return;
      }
      setSelectedFile(f);
      setStatus(null);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const f = e.dataTransfer.files[0];
      const ext = f.name.split('.').pop().toLowerCase();
      if (!['pdf', 'txt', 'md'].includes(ext)) {
        setStatus({ type: 'error', message: 'Only .pdf, .txt, and .md formats are supported.' });
        return;
      }
      setSelectedFile(f);
      setStatus(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setStatus({ type: 'error', message: 'Please select a document to upload.' });
      return;
    }

    setLoading(true);
    setStatus(null);

    try {
      if (userRole === 'admin') {
        if (!adminKey.trim()) {
          setStatus({ type: 'error', message: 'Admin API Key is required for direct knowledge base indexing.' });
          setLoading(false);
          return;
        }
        const data = await uploadDocument(selectedFile, adminKey);
        setStatus({
          type: 'success',
          message: `Directly indexed "${data.file}" into Pinecone! Created ${data.chunks} chunks (${data.ids_created} vectors).`,
        });
      } else {
        const data = await submitDocumentForReview(selectedFile, submitterNotes);
        setStatus({
          type: 'success',
          message: `Document "${data.filename}" submitted for Human-in-the-Loop review. An IT administrator must approve it before it becomes active in knowledge retrieval.`,
        });
        setSubmitterNotes('');
      }
      setSelectedFile(null);
    } catch (err) {
      setStatus({
        type: 'error',
        message: err.message || 'Failed to process document.',
      });
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div className="modal-icon-badge">
              {userRole === 'admin' ? <UploadCloudIcon className="w-5 h-5" /> : <ShieldIcon className="w-5 h-5" />}
            </div>
            <div>
              <h2>{userRole === 'admin' ? 'Ingest Knowledge Document' : 'Submit Document for Review'}</h2>
              <p className="modal-sub">
                {userRole === 'admin'
                  ? 'Directly index internal IT policies or guides into Pinecone'
                  : 'Human-in-the-Loop: Pending administrator review and approval'}
              </p>
            </div>
          </div>
          <button className="btn-modal-close" onClick={onClose} title="Close">
            <XIcon className="w-5 h-5" />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          {userRole === 'admin' && (
            <div className="input-group">
              <label className="input-label" htmlFor="adminKeyInput">
                Admin Authentication Key
              </label>
              <div className="input-with-action">
                <input
                  id="adminKeyInput"
                  type={showKey ? 'text' : 'password'}
                  className="text-input"
                  placeholder="Enter ADMIN_API_KEY"
                  value={adminKey}
                  onChange={(e) => setAdminKey(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="btn-input-icon"
                  onClick={() => setShowKey(!showKey)}
                  title={showKey ? 'Hide key' : 'Show key'}
                >
                  {showKey ? <EyeOffIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {userRole !== 'admin' && (
            <div className="input-group">
              <label className="input-label" htmlFor="submitterNotes">
                Submission Notes (Optional)
              </label>
              <input
                id="submitterNotes"
                type="text"
                className="text-input"
                placeholder="e.g., Updated VPN setup policy for macOS"
                value={submitterNotes}
                onChange={(e) => setSubmitterNotes(e.target.value)}
              />
            </div>
          )}

          <div
            className={`file-dropzone ${selectedFile ? 'has-file' : ''}`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => document.getElementById('kbFileInput').click()}
          >
            <input
              id="kbFileInput"
              type="file"
              accept=".pdf,.txt,.md"
              onChange={handleFileChange}
            />
            {selectedFile ? (
              <div className="dropzone-file-preview">
                <FileTextIcon className="w-8 h-8 dropzone-file-icon" />
                <div className="dropzone-file-info">
                  <span className="dropzone-file-name">{selectedFile.name}</span>
                  <span className="dropzone-file-meta">{formatFileSize(selectedFile.size)} • Click to change</span>
                </div>
              </div>
            ) : (
              <>
                <UploadCloudIcon className="w-8 h-8 dropzone-upload-icon" />
                <div className="file-dropzone-text">
                  <strong>Click to select a file</strong> or drag & drop here
                </div>
                <div className="file-dropzone-badges">
                  <span className="format-badge">.PDF</span>
                  <span className="format-badge">.TXT</span>
                  <span className="format-badge">.MD</span>
                </div>
              </>
            )}
          </div>

          {status && (
            <div className={`upload-status-alert ${status.type}`}>
              <div className="status-alert-content">
                {status.type === 'success' ? (
                  <CheckIcon className="w-4 h-4 status-alert-icon" />
                ) : (
                  <AlertCircleIcon className="w-4 h-4 status-alert-icon" />
                )}
                <span>{status.message}</span>
              </div>
            </div>
          )}

          <div className="modal-actions">
            <button
              type="button"
              className="btn-modal-cancel"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-modal-submit"
              disabled={loading || !selectedFile}
            >
              {loading ? (
                <>
                  <div className="dots-loader">
                    <span />
                    <span />
                    <span />
                  </div>
                  <span>{userRole === 'admin' ? 'Chunking & Indexing...' : 'Submitting to Queue...'}</span>
                </>
              ) : (
                <>
                  {userRole === 'admin' ? <UploadCloudIcon className="w-4 h-4" /> : <ShieldIcon className="w-4 h-4" />}
                  <span>{userRole === 'admin' ? 'Index Document' : 'Submit for Review'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
