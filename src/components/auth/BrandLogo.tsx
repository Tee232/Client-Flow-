import logoFullDark from '../../assets/logo-full-dark.png';
import logoFullLight from '../../assets/logo-full-light.png';
import logoSymbol from '../../assets/logo-symbol.png';
import { useTheme } from '../../hooks/useTheme';
import { cn } from '../../lib/cn';

export interface BrandLogoProps {
  /** Use 'full' for the symbol + wordmark lockup, or 'symbol' for the app icon mark. */
  variant?: 'full' | 'symbol';
  className?: string;
  alt?: string;
}

/**
 * Renders the ClientFlow brand mark recolored to match the design system and active theme.
 */
export function BrandLogo({ variant = 'full', className, alt = 'ClientFlow' }: BrandLogoProps) {
  const { resolvedTheme } = useTheme();

  const logoFilterClass =
    resolvedTheme === 'dark'
      ? '[filter:hue-rotate(155deg)_saturate(1.05)_brightness(1.08)]'
      : '[filter:hue-rotate(155deg)_saturate(1.15)]';

  if (variant === 'symbol') {
    return (
      <img
        src={logoSymbol}
        alt={alt}
        className={cn(
          'h-9 w-9 shrink-0 rounded-[8px] object-contain select-none',
          logoFilterClass,
          className
        )}
      />
    );
  }

  return (
    <img
      src={resolvedTheme === 'dark' ? logoFullDark : logoFullLight}
      alt={alt}
      className={cn('h-9 w-auto shrink-0 object-contain select-none', logoFilterClass, className)}
    />
  );
}
