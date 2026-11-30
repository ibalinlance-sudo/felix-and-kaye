import '@/components/loader/loading-screen.css';

/**
 * Plain silk fabric background (no photos) shared by the loading screen, the envelope
 * and the home hero, so the look carries straight across each hand-off.
 * Fills its positioned parent; styles in loading-screen.css → .silk-backdrop.
 */
export function SilkBackdrop({ className = '' }: { className?: string }) {
  return (
    <div className={`silk-backdrop loading-screen__silk ${className}`.trim()} aria-hidden="true">
      <div className="loading-screen__silk-fold loading-screen__silk-fold--a" />
      <div className="loading-screen__silk-fold loading-screen__silk-fold--b" />
      <div className="loading-screen__silk-sheen" />
      <div className="loading-screen__silk-grain" />
    </div>
  );
}
