import React, { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { SPRING_TACTILE } from '../../lib/motion.ts';

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'dark' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  strength?: number;
  children: React.ReactNode;
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  variant = 'primary',
  size = 'md',
  strength = 0.22,
  className = '',
  children,
  onMouseMove,
  onMouseLeave,
  ...props
}) => {
  const ref = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!reduced && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      setOffset({
        x: (e.clientX - cx) * strength,
        y: (e.clientY - cy) * strength,
      });
    }
    onMouseMove?.(e);
  };

  const handleLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    setOffset({ x: 0, y: 0 });
    onMouseLeave?.(e);
  };

  const variantClasses = {
    primary:
      'bg-[#0a0a0c] text-white hover:bg-[#1e1f24] font-semibold',
    dark:
      'bg-[#ff6214] text-[#0a0a0c] hover:bg-[#ff7a33] font-semibold',
    outline:
      'border border-[#0a0a0c]/35 bg-transparent text-[#0a0a0c] hover:bg-[#0a0a0c] hover:text-white font-semibold',
    ghost:
      'bg-transparent text-[#0a0a0c] hover:bg-black/10 font-medium',
  }[variant];

  const sizeClasses = {
    sm: 'px-4 py-2 text-xs',
    md: 'px-6 py-2.5 text-sm',
    lg: 'px-7 py-3.5 text-sm',
  }[size];

  return (
    <motion.button
      ref={ref}
      animate={{ x: offset.x, y: offset.y }}
      whileTap={reduced ? undefined : { scale: 0.96 }}
      transition={SPRING_TACTILE}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`inline-flex items-center justify-center gap-2 rounded-full whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:opacity-45 disabled:cursor-not-allowed ${variantClasses} ${sizeClasses} ${className}`}
      {...(props as React.ComponentPropsWithoutRef<typeof motion.button>)}
    >
      {children}
    </motion.button>
  );
};
