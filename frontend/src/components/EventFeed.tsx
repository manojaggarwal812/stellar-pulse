import type { ChainEvent } from '../services/stellar';

interface Props {
  events: ChainEvent[];
}

const TYPE_LABELS: Record<ChainEvent['type'], string> = {
  campaign_created: 'New Campaign',
  contribution: 'Contribution',
  deposit: 'Deposit',
  campaign_closed: 'Closed',
};

export function EventFeed({ events }: Props) {
  if (events.length === 0) {
    return (
      <aside className="event-feed">
        <h2>Live Events</h2>
        <p className="muted">Waiting for on-chain activity...</p>
      </aside>
    );
  }

  return (
    <aside className="event-feed">
      <h2>Live Events</h2>
      <ul className="event-list">
        {events.map((evt) => (
          <li key={evt.id} className={`event-item event-${evt.type}`}>
            <span className="event-type">{TYPE_LABELS[evt.type]}</span>
            <span className="event-msg">{evt.message}</span>
            {evt.txHash && (
              <a
                className="event-tx"
                href={`https://stellar.expert/explorer/testnet/tx/${evt.txHash}`}
                target="_blank"
                rel="noreferrer"
              >
                View tx
              </a>
            )}
          </li>
        ))}
      </ul>
    </aside>
  );
}
