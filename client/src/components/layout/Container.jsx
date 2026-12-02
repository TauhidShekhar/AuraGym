import { cn } from '../../utils/cn';

export default function Container({ children, size = 'default', className = '' }) {
  const maxWidth = {
    sm: 'max-w-3xl',
    md: 'max-w-5xl',
    default: 'max-w-canvas',
  };

  return (
    <div className={cn('mx-auto w-full px-4 xs:px-5 md:px-8 xl:px-12', maxWidth[size] || maxWidth.default, className)}>
      {children}
    </div>
  );
}
