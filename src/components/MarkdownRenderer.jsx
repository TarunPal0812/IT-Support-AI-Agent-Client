import React, { useState } from 'react';
import { CopyIcon, CheckIcon, ExternalLinkIcon, TerminalIcon } from './Icons';

function formatInline(text = '') {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="inline-link">$1</a>')
    .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_]+)__/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/_([^_]+)_/g, '<em>$1</em>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>')
    .replace(/\n/g, '<br/>');
}

function CodeBlock({ code, language }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="code-block-container">
      <div className="code-block-header">
        <span className="code-block-lang">
          <TerminalIcon className="w-3.5 h-3.5" />
          <span>{language || 'code'}</span>
        </span>
        <button
          onClick={handleCopy}
          className="btn-code-copy"
          title="Copy code"
        >
          {copied ? (
            <>
              <CheckIcon className="w-3.5 h-3.5" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <CopyIcon className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="code-block-pre">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export default function MarkdownRenderer({ content }) {
  if (!content) return null;

  const rawBlocks = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="markdown-body">
      {rawBlocks.map((block, bIdx) => {
        if (block.startsWith('```') && block.endsWith('```')) {
          const inner = block.slice(3, -3);
          const firstLineBreak = inner.indexOf('\n');
          let lang = 'text';
          let code = inner;
          if (firstLineBreak !== -1) {
            const potentialLang = inner.slice(0, firstLineBreak).trim();
            if (potentialLang && !potentialLang.includes(' ') && potentialLang.length < 20) {
              lang = potentialLang;
              code = inner.slice(firstLineBreak + 1);
            }
          }
          return <CodeBlock key={bIdx} code={code.trimEnd()} language={lang} />;
        }

        const lines = block.split(/\r?\n/);
        const elements = [];
        let i = 0;

        while (i < lines.length) {
          const line = lines[i];
          const trimmed = line.trim();

          if (!trimmed) {
            i++;
            continue;
          }

          if (trimmed.startsWith('# ')) {
            elements.push(<h1 key={i} className="md-h1" dangerouslySetInnerHTML={{ __html: formatInline(trimmed.slice(2)) }} />);
            i++;
            continue;
          }
          if (trimmed.startsWith('## ')) {
            elements.push(<h2 key={i} className="md-h2" dangerouslySetInnerHTML={{ __html: formatInline(trimmed.slice(3)) }} />);
            i++;
            continue;
          }
          if (trimmed.startsWith('### ')) {
            elements.push(<h3 key={i} className="md-h3" dangerouslySetInnerHTML={{ __html: formatInline(trimmed.slice(4)) }} />);
            i++;
            continue;
          }
          if (trimmed.startsWith('#### ')) {
            elements.push(<h4 key={i} className="md-h4" dangerouslySetInnerHTML={{ __html: formatInline(trimmed.slice(5)) }} />);
            i++;
            continue;
          }
          if (trimmed.startsWith('##### ')) {
            elements.push(<h5 key={i} className="md-h5" dangerouslySetInnerHTML={{ __html: formatInline(trimmed.slice(6)) }} />);
            i++;
            continue;
          }
          if (trimmed.startsWith('###### ')) {
            elements.push(<h6 key={i} className="md-h6" dangerouslySetInnerHTML={{ __html: formatInline(trimmed.slice(7)) }} />);
            i++;
            continue;
          }

          if (trimmed.startsWith('> ')) {
            const quoteLines = [];
            while (i < lines.length && lines[i].trim().startsWith('> ')) {
              quoteLines.push(lines[i].trim().slice(2));
              i++;
            }
            elements.push(
              <blockquote key={`quote-${i}`} className="md-blockquote" dangerouslySetInnerHTML={{ __html: formatInline(quoteLines.join('\n')) }} />
            );
            continue;
          }

          if (trimmed.startsWith('|')) {
            const tableLines = [];
            while (i < lines.length && lines[i].trim().startsWith('|')) {
              tableLines.push(lines[i].trim());
              i++;
            }
            if (tableLines.length >= 2) {
              const parseRow = (r) => r.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
              const headers = parseRow(tableLines[0]);
              const rows = tableLines.slice(2).map(parseRow);
              elements.push(
                <div key={`tbl-${i}`} className="table-responsive">
                  <table className="md-table">
                    <thead>
                      <tr>
                        {headers.map((h, hIdx) => (
                          <th key={hIdx} dangerouslySetInnerHTML={{ __html: formatInline(h) }} />
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} dangerouslySetInnerHTML={{ __html: formatInline(cell) }} />
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
              continue;
            } else if (tableLines.length === 1) {
              elements.push(
                <p key={`tbl-single-${i}`} className="md-p" dangerouslySetInnerHTML={{ __html: formatInline(tableLines[0]) }} />
              );
              continue;
            }
          }

          if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
            const listItems = [];
            while (i < lines.length && (lines[i].trim().startsWith('- ') || lines[i].trim().startsWith('* '))) {
              listItems.push(lines[i].trim().replace(/^[-*]\s+/, ''));
              i++;
            }
            elements.push(
              <ul key={`ul-${i}`} className="md-ul">
                {listItems.map((item, lIdx) => (
                  <li key={lIdx} dangerouslySetInnerHTML={{ __html: formatInline(item) }} />
                ))}
              </ul>
            );
            continue;
          }

          if (/^\d+\.\s+/.test(trimmed)) {
            const listItems = [];
            while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
              listItems.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
              i++;
            }
            elements.push(
              <ol key={`ol-${i}`} className="md-ol">
                {listItems.map((item, lIdx) => (
                  <li key={lIdx} dangerouslySetInnerHTML={{ __html: formatInline(item) }} />
                ))}
              </ol>
            );
            continue;
          }

          const paraLines = [];
          while (
            i < lines.length &&
            lines[i].trim() &&
            !lines[i].trim().startsWith('#') &&
            !lines[i].trim().startsWith('> ') &&
            !lines[i].trim().startsWith('|') &&
            !lines[i].trim().startsWith('- ') &&
            !lines[i].trim().startsWith('* ') &&
            !/^\d+\.\s+/.test(lines[i].trim())
          ) {
            paraLines.push(lines[i]);
            i++;
          }
          if (paraLines.length > 0) {
            elements.push(
              <p key={`p-${i}`} className="md-p" dangerouslySetInnerHTML={{ __html: formatInline(paraLines.join(' ')) }} />
            );
          } else if (i < lines.length) {
            elements.push(
              <p key={`fallback-${i}`} className="md-p" dangerouslySetInnerHTML={{ __html: formatInline(lines[i]) }} />
            );
            i++;
          }
        }

        return <React.Fragment key={bIdx}>{elements}</React.Fragment>;
      })}
    </div>
  );
}
