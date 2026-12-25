import React, { useState } from 'react';
import { Share2, X, Copy, Check, Mail, Download, MessageCircle, Send } from 'lucide-react';

interface ShareButtonProps {
  title: string;
  text: string;
  url?: string;
  fileGetter?: () => Promise<File | null> | File | null;
  downloadUrl?: string;
  downloadFilename?: string;
  variant?: 'icon' | 'pill' | 'button';
  dark?: boolean;
  label?: string;
  className?: string;
}

export const ShareButton: React.FC<ShareButtonProps> = ({
  title,
  text,
  url,
  fileGetter,
  downloadUrl,
  downloadFilename = 'radio-flores.wav',
  variant = 'icon',
  dark = false,
  label = 'Compartir',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [nativeError, setNativeError] = useState('');

  const shareUrl = url || (typeof window !== 'undefined' ? window.location.href : '');
  const trimmedText = (text || '').trim();
  const fullMessage = trimmedText ? `${title}\n\n${trimmedText}\n\n${shareUrl}` : `${title}\n\n${shareUrl}`;
  const encodedText = encodeURIComponent(trimmedText ? `${title} — ${trimmedText}` : title);
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedFull = encodeURIComponent(fullMessage);

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    setNativeError('');
    setCopied(false);
    setIsOpen(true);
  };

  const handleNativeShare = async () => {
    setNativeError('');
    try {
      const file = fileGetter ? await fileGetter() : null;
      if (file && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({ title, text: trimmedText || title, files: [file] });
      } else {
        await navigator.share({ title, text: trimmedText || title, url: shareUrl });
      }
      setIsOpen(false);
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setNativeError('No se pudo abrir el menú de compartir del dispositivo. Usa las opciones de abajo.');
      }
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = fullMessage;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const triggerClass = (() => {
    if (variant === 'pill') {
      return dark
        ? 'inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-zinc-800 hover:bg-zinc-700 text-white border border-zinc-700 transition-colors'
        : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-stone-100 hover:bg-rose-50 hover:text-rose-600 text-stone-600 transition-colors';
    }
    if (variant === 'button') {
      return dark
        ? 'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-zinc-800 hover:bg-zinc-700 text-white border border-zinc-700 transition-colors'
        : 'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-white border border-zinc-200 text-zinc-700 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors';
    }
    return dark
      ? 'p-2 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-colors'
      : 'p-2 rounded-full text-zinc-400 hover:text-rose-600 hover:bg-rose-50 transition-colors';
  })();

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className={`${triggerClass} ${className}`}
        title={label}
        aria-label={label}
      >
        <Share2 className="w-4 h-4" />
        {variant !== 'icon' && <span>{label}</span>}
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-[120] bg-stone-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen(false);
          }}
        >
          <div
            className="bg-white text-zinc-800 rounded-[2rem] p-6 sm:p-8 max-w-sm w-full shadow-2xl border border-stone-100 relative max-h-[90dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-full text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100 transition-colors"
              aria-label="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-5 pr-8">
              <h3 className="font-serif font-bold text-xl text-zinc-900">Compartir</h3>
              <p className="text-xs text-zinc-500 mt-1 line-clamp-2">{title}</p>
            </div>

            {canNativeShare && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="w-full mb-4 py-3 px-4 bg-zinc-900 hover:bg-black text-white rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-colors shadow-md"
              >
                <Share2 className="w-4 h-4" />
                {fileGetter ? 'Compartir audio y texto...' : 'Compartir desde el dispositivo...'}
              </button>
            )}

            {nativeError && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-xl p-2.5 mb-4">
                {nativeError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3 mb-4">
              <a
                href={`https://wa.me/?text=${encodedFull}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 py-3 px-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs transition-colors"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp
              </a>
              <a
                href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 py-3 px-3 rounded-2xl bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold text-xs transition-colors"
              >
                <Send className="w-4 h-4" /> Telegram
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 py-3 px-3 rounded-2xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs transition-colors"
              >
                <span className="font-serif font-bold text-sm leading-none">f</span> Facebook
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 py-3 px-3 rounded-2xl bg-zinc-100 hover:bg-zinc-200 text-zinc-800 font-bold text-xs transition-colors"
              >
                <span className="font-bold text-sm leading-none">𝕏</span> X / Twitter
              </a>
            </div>

            <div className="space-y-2">
              <a
                href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodedFull}`}
                className="w-full py-2.5 px-4 rounded-xl border border-zinc-200 text-zinc-700 hover:bg-zinc-50 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Mail className="w-4 h-4" /> Enviar por correo
              </a>
              <button
                type="button"
                onClick={handleCopy}
                className={`w-full py-2.5 px-4 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 transition-colors ${
                  copied
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                }`}
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? '¡Copiado al portapapeles!' : 'Copiar texto y enlace'}
              </button>
              {downloadUrl && (
                <a
                  href={downloadUrl}
                  download={downloadFilename}
                  className="w-full py-2.5 px-4 rounded-xl bg-rose-50 border border-rose-100 text-rose-700 hover:bg-rose-100 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4" /> Descargar audio
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
