import { es } from '../lib/i18n/es';
import { useStore } from '../state/store';

export function ConnectionBadge() {
  const c = useStore((s) => s.connection);
  return (
    <span className={`conn conn-${c}`} role="status" aria-live="polite">
      <i aria-hidden /> {es.conn[c]}
    </span>
  );
}
