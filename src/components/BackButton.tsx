import { hapticLight } from '../utils/haptics';
import { IconArrowLeft } from './Icons';

interface BackButtonProps {
  onClick: () => void;
  label?: string;
  className?: string;
}

export function BackButton({ onClick, label = 'Back', className = '' }: BackButtonProps) {
  return (
    <button
      type="button"
      onClick={() => {
        hapticLight();
        onClick();
      }}
      aria-label={label}
      className={`back-btn inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px] text-[var(--text)] ${className}`}
    >
      <IconArrowLeft size={20} />
    </button>
  );
}
