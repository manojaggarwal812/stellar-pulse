import type { Campaign } from '../services/stellar';

interface Props {
  campaign: Campaign;
  onContribute: (id: number) => void;
  disabled?: boolean;
}

function formatAmount(value: number) {
  return new Intl.NumberFormat('en-US').format(value);
}

export function CampaignCard({ campaign, onContribute, disabled }: Props) {
  const progress = Math.min(100, Math.round((campaign.raised / campaign.goal) * 100));

  return (
    <article className="campaign-card">
      <header>
        <h3>{campaign.title}</h3>
        <span className={`badge ${campaign.active ? 'badge-active' : 'badge-complete'}`}>
          {campaign.active ? 'Active' : 'Funded'}
        </span>
      </header>
      <p className="campaign-desc">{campaign.description}</p>
      <div className="progress-bar" aria-label={`${progress}% funded`}>
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>
      <div className="campaign-stats">
        <span>
          <strong>{formatAmount(campaign.raised)}</strong> / {formatAmount(campaign.goal)} XLM
        </span>
        <span>{progress}%</span>
      </div>
      <button
        type="button"
        className="btn btn-primary"
        onClick={() => onContribute(campaign.id)}
        disabled={disabled || !campaign.active}
      >
        Contribute
      </button>
    </article>
  );
}
