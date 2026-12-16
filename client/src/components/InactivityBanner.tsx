import { useCountdown } from '../hooks/useCountdown';
import { es } from '../lib/i18n/es';

export function InactivityBanner({ closesAt, clockOffset }: { closesAt: number; clockOffset: number }) {
  const remaining = useCountdown(closesAt, clockOffset, 250);
  const secs = Math.ceil((remaining ?? 0) / 1000);
  return (
    <div className="banner" role="alert">
      {es.room.closing(secs)}
    </div>
  );
}
