import { useCallback, useEffect, useRef, useState } from 'react';
import { profile } from '@/data';

/** The public contact address, from the single source of truth (`profile.links.email`). */
export const CONTACT_EMAIL = profile.links.email.replace(/^mailto:/, '');

const COPIED_RESET_MS = 2000;

/**
 * Legacy path for browsers / contexts without the async Clipboard API (http, old WebViews,
 * denied permission): a hidden read-only textarea + `execCommand('copy')`, restoring focus after.
 */
function copyWithTextarea(text: string): boolean {
  if (typeof document === 'undefined') return false;
  const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.setAttribute('aria-hidden', 'true');
  textarea.style.position = 'fixed';
  textarea.style.top = '0';
  textarea.style.left = '0';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';
  document.body.appendChild(textarea);
  textarea.select();
  textarea.setSelectionRange(0, text.length);
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }
  textarea.remove();
  previousFocus?.focus({ preventScroll: true });
  return copied;
}

async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Permission denied / insecure context: fall through to the legacy path
    }
  }
  return copyWithTextarea(text);
}

/**
 * One-click "copy my email" for recruiters who don't use a desktop mail client.
 * `copy()` resolves to whether the address reached the clipboard; `copied` stays true for 2 s.
 */
export function useCopyEmail() {
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    },
    [],
  );

  const copy = useCallback(async (): Promise<boolean> => {
    const ok = await copyText(CONTACT_EMAIL);
    if (!ok) return false;
    setCopied(true);
    if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => {
      resetTimer.current = null;
      setCopied(false);
    }, COPIED_RESET_MS);
    return true;
  }, []);

  return { email: CONTACT_EMAIL, copied, copy };
}
