import React from 'react';
import Icon from '@/components/common/Icon';

function getInitial(name) {
  const trimmed = name.trim();
  if (!trimmed) return '';
  // Malayalam letters can be several code points, so split by visible character
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const [first] = new Intl.Segmenter('ml', { granularity: 'grapheme' }).segment(trimmed);
    return first.segment.toUpperCase();
  }
  return Array.from(trimmed)[0].toUpperCase();
}

/** White circle with the first letter of the person's name. Decorative: label the parent. */
export default function Avatar({ name, className = '' }) {
  const initial = getInitial(name);
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center rounded-full bg-white text-[#B8220B] font-sans font-bold select-none ${className}`}
    >
      {initial || <Icon name="person" className="text-[1.2em]" />}
    </span>
  );
}
