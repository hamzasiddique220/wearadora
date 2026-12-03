import { DELIVERY_ZONES } from '@/lib/constants';

/** Delivery time for each area, one per line. */
export default function DeliveryTimes() {
  return (
    <ul className="space-y-1">
      {DELIVERY_ZONES.map((zone) => (
        <li key={zone.name} className="flex justify-between gap-4">
          <span className="text-mocha">{zone.name}</span>
          <span className="whitespace-nowrap">{zone.time}</span>
        </li>
      ))}
    </ul>
  );
}
