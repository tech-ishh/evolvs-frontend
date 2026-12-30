import React, { useState, useRef, useEffect } from 'react';
import { Image, Video, FileText, ArrowUp, X } from 'lucide-react';
import { getFileKind } from '../../services/messageService.js';

const MAX_MB = { image: 10, video: 50, document: 20 };
const MAX_FILES = 10;

const CHIPS = [
  { id: 'photo', label: 'Photo', Icon: Image, accept: 'image/*' },
  { id: 'video', label: 'Video', Icon: Video, accept: 'video/*' },
  { id: 'doc', label: 'Document', Icon: FileText, accept: '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip' },
];

export default function ChatComposer({ onSend, onSendFile }) {
  const [text, setText] = useState('');
  const [pending, setPending] = useState([]); // [{ id, file, kind, previewUrl }]
  const [notice, setNotice] = useState('');
  const [sending, setSending] = useState(false);
  const textareaRef = useRef(null);
  const fileRef = useRef(null);
  const noticeTimer = useRef(null);
  const pendingRef = useRef([]);
  pendingRef.current = pending;

  const release = (items) => items.forEach((p) => p.previewUrl && URL.revokeObjectURL(p.previewUrl));

  useEffect(() => () => {
    clearTimeout(noticeTimer.current);
    release(pendingRef.current);
  }, []);

  const showNotice = (msg) => {
    setNotice(msg);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(''), 3000);
  };

  const openPicker = (accept) => {
    fileRef.current.accept = accept;
    fileRef.current.click();
  };

  const handlePick = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    const room = MAX_FILES - pending.length;
    if (files.length > room) showNotice(`You can send up to ${MAX_FILES} files at once`);

    const added = [];
    files.slice(0, room).forEach((file) => {
      const kind = getFileKind(file);
      if (file.size > MAX_MB[kind] * 1024 * 1024) {
        showNotice(`${file.name} must be under ${MAX_MB[kind]} MB`);
        return;
      }
      added.push({
        id: `${file.name}-${Date.now()}-${added.length}`,
        file,
        kind,
        previewUrl: kind === 'image' ? URL.createObjectURL(file) : '',
      });
    });
    setPending((prev) => [...prev, ...added]);
    textareaRef.current?.focus();
  };

  const removeFile = (item) => {
    release([item]);
    setPending((prev) => prev.filter((p) => p.id !== item.id));
  };

  const handleSend = async () => {
    const trimmed = text.trim();
    if (sending || (!trimmed && pending.length === 0)) return;

    const files = pending;
    setText('');
    setPending([]);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';

    if (files.length === 0) {
      onSend(trimmed);
      return;
    }

    setSending(true);
    let failed = 0;
    // one upload at a time; the caption goes with the first file
    for (let i = 0; i < files.length; i += 1) {
      try {
        await onSendFile(files[i].file, i === 0 ? trimmed : '');
      } catch {
        failed += 1;
      }
    }
    release(files);
    setSending(false);
    if (failed) showNotice(`${failed} file(s) failed to upload`);
  };

  const handleInput = (e) => {
    setText(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="mp-composer">
      {notice && <div className="mp-coming-soon" role="status">{notice}</div>}

      {pending.length > 0 && (
        <div className="mp-tray">
          {pending.map((p) => (
            <div key={p.id} className="mp-tray-item" title={p.file.name}>
              {p.kind === 'image'
                ? <img src={p.previewUrl} alt={p.file.name} />
                : <span>{p.kind === 'video' ? <Video size={20} /> : <FileText size={20} />}</span>}
              <button type="button" onClick={() => removeFile(p)} aria-label={`Remove ${p.file.name}`}>
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="mp-chips">
        {CHIPS.map(({ id, label, Icon, accept }) => (
          <button key={id} type="button" className="mp-chip" disabled={sending} onClick={() => openPicker(accept)}>
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      <input ref={fileRef} type="file" hidden multiple onChange={handlePick} />

      <div className="mp-input-pill">
        <textarea
          ref={textareaRef}
          className="mp-composer-textarea"
          placeholder={sending ? 'Uploading…' : 'Type your message here'}
          value={text}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          rows={1}
          aria-label="Message input"
        />
        <button
          type="button"
          className="mp-send-btn"
          onClick={handleSend}
          disabled={sending || (!text.trim() && pending.length === 0)}
          aria-label="Send message"
        >
          <ArrowUp size={20} />
        </button>
      </div>
    </div>
  );
}
