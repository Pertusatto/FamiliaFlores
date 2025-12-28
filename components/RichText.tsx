import React from 'react';

interface RichTextProps {
  text: string;
  className?: string;
}

export const RichText: React.FC<RichTextProps> = ({ text, className }) => {
  if (!text || typeof text !== 'string') return null;

  const urlRegex = /(https?:\/\/[^\s]+)/g;
  
  return (
    <span className={className}>
      {text.split(urlRegex).map((part, i) => (
        part.match(urlRegex) ? (
          <a 
            key={i} 
            href={part} 
            target="_blank" 
            rel="noopener noreferrer" 
            className="text-rose-600 hover:text-rose-800 underline decoration-rose-300 decoration-2 underline-offset-2 break-all" 
            onClick={e => e.stopPropagation()}
          >
            {part}
          </a>
        ) : (
          part
        )
      ))}
    </span>
  );
};