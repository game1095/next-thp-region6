'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';

interface SpinnerProps {
  size?: number;
  color?: string;
  className?: string;
  sx?: { color?: string };
}

/**
 * Lightweight drop-in replacement for MUI CircularProgress using lucide-react.
 * Eliminates @mui/material + @emotion runtime overhead across all pages.
 */
export default function Spinner({
  size = 16,
  color,
  className = '',
  sx,
}: SpinnerProps) {
  const resolvedColor = sx?.color ?? (color && color !== 'inherit' ? color : undefined);
  return (
    <Loader2
      size={size}
      strokeWidth={2.25}
      className={`animate-spin inline-block shrink-0 ${className}`.trim()}
      style={resolvedColor ? { color: resolvedColor } : undefined}
      aria-label="กำลังโหลด"
    />
  );
}

