import { Check, Copy } from 'lucide-react';
import { useCopyEmail } from '@/hooks/useCopyEmail';
import { useI18n } from '@/i18n/useI18n';

interface CopyEmailButtonProps {
  /** Resting label (e.g. "Copiar" next to a visible address, "Copiar email" on its own). */
  label: string;
  className: string;
  /** Classes added while the "Copied!" confirmation shows. */
  copiedClassName?: string;
}

/**
 * Text button that copies the contact email in one click and confirms in place ("¡Copiado!"),
 * announced politely to screen readers. Sits next to a `mailto:` link, never replacing it.
 */
export function CopyEmailButton({ label, className, copiedClassName = '' }: CopyEmailButtonProps) {
  const { t } = useI18n();
  const { email, copied, copy } = useCopyEmail();

  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={t.contact.copyAria.replace('{email}', email)}
      className={`${className} ${copied ? copiedClassName : ''}`}
    >
      {copied ? <Check aria-hidden="true" className="h-3.5 w-3.5" /> : <Copy aria-hidden="true" className="h-3.5 w-3.5" />}
      {copied ? t.contact.copied : label}
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? t.contact.copiedAnnouncement.replace('{email}', email) : ''}
      </span>
    </button>
  );
}
