import { useEffect, useRef, useState } from 'react';
import { API_BASE, adminFetch } from '../utils/api';
import { swalToast } from '../utils/swal';

export function fmtMoney(val, decimals = 2) {
  return Number(val || 0).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function fmtIst(dt) {
  if (!dt) return '-';
  return new Date(dt).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function fmtIstTime(dt) {
  if (!dt) return '-';
  return new Date(dt).toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

export function uploadUrl(p) {
  if (!p) return '';
  const str = String(p).replace(/\\/g, '/');
  if (str.startsWith('http://') || str.startsWith('https://') || str.startsWith('data:') || str.startsWith('blob:')) {
    return str;
  }
  const normalized = str.startsWith('/uploads/') ? str : `/uploads/${str.replace(/^\/+/, '')}`;
  return `${API_BASE}${normalized}`;
}

export function FlashAlert({ msg, onClose }) {
  const lastShownRef = useRef('');

  useEffect(() => {
    if (!msg?.text) {
      lastShownRef.current = '';
      return;
    }
    const key = `${msg.type || 'success'}:${msg.text}`;
    if (lastShownRef.current !== key) {
      lastShownRef.current = key;
      swalToast(msg.text, msg.type === 'error' ? 'error' : 'success');
    }
  }, [msg?.type, msg?.text]);

  if (!msg?.text) return null;
  const isErr = msg.type === 'error';
  return (
    <div
      className={`alert ${isErr ? 'alert-danger' : 'alert-success'} alert-dismissible fade show rounded-0 shadow-sm border-0 d-flex align-items-center gap-2 mb-4`}
      role="alert"
    >
      <i className={`fa-solid ${isErr ? 'fa-triangle-exclamation' : 'fa-circle-check'} fs-5`}></i>
      <div className="flex-grow-1 fw-semibold small">{msg.text}</div>
      {onClose && <button type="button" className="btn-close" aria-label="Close" onClick={onClose}></button>}
    </div>
  );
}

/**
 * Exact 1:1 port of admin/partials/game-status-toggle.blade.php
 */
export function GameStatusToggle({ gameKey, isActive, onToggled }) {
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    setBusy(true);
    try {
      const { ok, data } = await adminFetch(`/api/admin/games/${gameKey}/toggle-status`, {
        method: 'POST',
        body: JSON.stringify({ is_active: !isActive }),
      });
      onToggled?.({ ok, data });
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      disabled={busy}
      onClick={toggle}
      className={`btn btn-sm rounded-0 fw-bold px-3 ${
        isActive ? 'btn-outline-danger' : 'btn-success text-white shadow-sm'
      }`}
      title={isActive ? 'Click to Deactivate Game' : 'Click to Activate Game'}
    >
      {isActive ? (
        <>
          <i className="fa-solid fa-power-off me-1"></i> Status: Active (Deactivate)
        </>
      ) : (
        <>
          <i className="fa-solid fa-circle-play me-1"></i> Status: Inactive (Activate)
        </>
      )}
    </button>
  );
}

export function BootstrapPagination({ pagination, onPageChange }) {
  if (!pagination || pagination.last_page <= 1) return null;
  const { page, last_page: lastPage, total, per_page: perPage } = pagination;
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(total, page * perPage);

  const pages = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(lastPage, page + 2);
  for (let p = start; p <= end; p += 1) pages.push(p);

  return (
    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
      <div className="small text-muted">
        Showing <strong>{from}</strong> to <strong>{to}</strong> of <strong>{total}</strong> entries
      </div>
      <nav aria-label="Pagination">
        <ul className="pagination pagination-sm">
          <li className={`page-item ${page <= 1 ? 'disabled' : ''}`}>
            <button type="button" className="page-link" onClick={() => page > 1 && onPageChange(page - 1)}>
              &laquo;
            </button>
          </li>
          {start > 1 && (
            <li className="page-item">
              <button type="button" className="page-link" onClick={() => onPageChange(1)}>
                1
              </button>
            </li>
          )}
          {start > 2 && (
            <li className="page-item disabled">
              <span className="page-link">...</span>
            </li>
          )}
          {pages.map((p) => (
            <li key={p} className={`page-item ${p === page ? 'active' : ''}`}>
              <button type="button" className="page-link" onClick={() => onPageChange(p)}>
                {p}
              </button>
            </li>
          ))}
          {end < lastPage - 1 && (
            <li className="page-item disabled">
              <span className="page-link">...</span>
            </li>
          )}
          {end < lastPage && (
            <li className="page-item">
              <button type="button" className="page-link" onClick={() => onPageChange(lastPage)}>
                {lastPage}
              </button>
            </li>
          )}
          <li className={`page-item ${page >= lastPage ? 'disabled' : ''}`}>
            <button type="button" className="page-link" onClick={() => page < lastPage && onPageChange(page + 1)}>
              &raquo;
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}

export function BsModal({
  open,
  title,
  iconClass,
  headerClass = 'bg-white border-bottom',
  sizeClass = '',
  onClose,
  children,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const isDarkHdr = headerClass.includes('bg-dark') || headerClass.includes('bg-danger') || headerClass.includes('bg-primary') || headerClass.includes('bg-success');

  return (
    <div
      className="modal fade show d-block"
      tabIndex="-1"
      style={{ backgroundColor: 'rgba(2, 6, 23, 0.65)', zIndex: 1060 }}
      onClick={onClose}
    >
      <div className={`modal-dialog modal-dialog-centered ${sizeClass}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-content rounded-0 border-0 shadow-lg overflow-hidden">
          <div className={`modal-header py-3 px-4 ${headerClass}`}>
            <h5 className="modal-title fw-bold fs-6 d-flex align-items-center gap-2 mb-0">
              {iconClass && <i className={iconClass}></i>}
              <span>{title}</span>
            </h5>
            <button
              type="button"
              className={`btn-close ${isDarkHdr ? 'btn-close-white' : ''}`}
              aria-label="Close"
              onClick={onClose}
            ></button>
          </div>
          <div className="modal-body p-4">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function ImageLightboxModal({ src, title, subtitle, onClose }) {
  return (
    <BsModal open={Boolean(src)} title={title || 'Image Preview'} iconClass="fa-solid fa-image text-info" headerClass="bg-dark text-white" sizeClass="modal-lg" onClose={onClose}>
      {src && (
        <div className="text-center">
          {subtitle && <div className="alert alert-light border small text-start mb-3">{subtitle}</div>}
          <div className="p-2 bg-light rounded-0 border d-inline-block mb-3">
            <img src={src} alt={title || 'Preview'} className="img-fluid rounded-0" style={{ maxHeight: '65vh' }} />
          </div>
          <div className="d-flex justify-content-end gap-2">
            <a href={src} download target="_blank" rel="noreferrer" className="btn btn-primary btn-sm rounded-0 px-3 fw-bold">
              <i className="fa-solid fa-download me-1"></i> Open / Download
            </a>
            <button type="button" onClick={onClose} className="btn btn-secondary btn-sm rounded-0 px-3">
              Close
            </button>
          </div>
        </div>
      )}
    </BsModal>
  );
}
