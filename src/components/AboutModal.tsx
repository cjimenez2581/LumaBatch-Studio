/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const AUTHOR_NAME = 'Christopher Jimenez';
const LINKEDIN_URL = 'https://www.linkedin.com/in/christopherjv/';
const REPO_URL = 'https://github.com/cjimenez2581/LumaBatch-Studio';
const LICENSE_URL = `${REPO_URL}/blob/main/LICENSE`;
const NOTICE_URL = `${REPO_URL}/blob/main/NOTICE`;
const CITATION_TEXT =
  'Jimenez, C. (2026). LumaBatch Studio. GitHub. https://github.com/cjimenez2581/LumaBatch-Studio';

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose }) => {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setCopied(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopyCitation = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(CITATION_TEXT);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = CITATION_TEXT;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures silently
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-[#15171B] border border-[#2A2F38] rounded-xl shadow-[0_24px_64px_rgba(0,0,0,0.75)] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#252A33] flex items-center justify-between gap-4">
          <div>
            <h2
              id="about-modal-title"
              className="font-display text-sm font-semibold text-[#F3F4F6]"
            >
              {t.app.brand}
            </h2>
            <p className="text-xs text-[#8C95A4] mt-0.5">
              {t.aboutModal.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.aboutModal.closeAria}
            className="p-1.5 text-[#8C95A4] hover:text-white rounded-md hover:bg-[#22262E] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Privacy note */}
          <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#101215] border border-[#232730]">
            <ShieldCheck className="w-4 h-4 text-[#E5A93B] shrink-0 mt-0.5" />
            <p className="text-xs text-[#B5BCC8] leading-relaxed">
              {t.aboutModal.privacyNote}
            </p>
          </div>

          {/* Author & Links */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#7D8593]">
                {t.aboutModal.createdBy}
              </span>
              <span className="font-mono text-[11px] text-[#7D8593]">
                © 2026–2027
              </span>
            </div>
            <div className="p-3 rounded-lg bg-[#101215] border border-[#232730] flex items-center justify-between gap-3 flex-wrap">
              <span className="text-xs font-semibold text-[#F3F4F6]">
                {AUTHOR_NAME}
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={LINKEDIN_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#D5DAE2] hover:text-white bg-[#1A1D24] hover:bg-[#232730] border border-[#2A2F38] rounded-md transition-colors"
                >
                  <span>LinkedIn</span>
                  <ExternalLink className="w-3 h-3 text-[#7D8593]" />
                </a>
                <a
                  href={REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#D5DAE2] hover:text-white bg-[#1A1D24] hover:bg-[#232730] border border-[#2A2F38] rounded-md transition-colors"
                >
                  <span>GitHub</span>
                  <ExternalLink className="w-3 h-3 text-[#7D8593]" />
                </a>
              </div>
            </div>
          </div>

          {/* License & Attribution */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#7D8593]">
                {t.aboutModal.licenseLabel}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-medium text-[#E5A93B] bg-[#E5A93B]/10 border border-[#E5A93B]/25 rounded">
                <Scale className="w-3 h-3" />
                Apache-2.0
              </span>
            </div>
            <div className="p-3 rounded-lg bg-[#101215] border border-[#232730] space-y-2">
              <p className="text-xs text-[#9AA2B1] leading-relaxed">
                {t.aboutModal.licenseDescription}
              </p>
              <div className="flex items-center gap-3 pt-0.5">
                <a
                  href={LICENSE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#E5A93B] hover:text-[#F0B94E] transition-colors"
                >
                  <span>{t.aboutModal.viewLicense}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={NOTICE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9AA2B1] hover:text-[#F3F4F6] transition-colors"
                >
                  <span>{t.aboutModal.viewNotice}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>

          {/* Citation */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#7D8593]">
                {t.aboutModal.citationLabel}
              </span>
              <button
                type="button"
                onClick={handleCopyCitation}
                className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-[#D5DAE2] hover:text-white bg-[#1A1D24] hover:bg-[#232730] border border-[#2A2F38] rounded transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span className="text-emerald-400">{t.aboutModal.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-[#7D8593]" />
                    <span>{t.aboutModal.copyCitation}</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-2.5 rounded-lg bg-[#0D0F12] border border-[#232730] font-mono text-[11px] text-[#B5BCC8] whitespace-pre-wrap break-words leading-relaxed select-all">
              {CITATION_TEXT}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#111317] border-t border-[#252A33] flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-[#D5DAE2] hover:text-white bg-[#1E2229] hover:bg-[#272C36] border border-[#2E3440] rounded-md transition-colors cursor-pointer"
          >
            {t.aboutModal.close}
          </button>
        </div>
      </div>
    </div>
  );
};
