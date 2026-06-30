import { type FormEvent, useState } from 'react';

interface Props {
  campaignTitle: string;
  onSubmit: (amount: number) => Promise<void>;
  onClose: () => void;
  loading?: boolean;
}

export function ContributeModal({ campaignTitle, onSubmit, onClose, loading }: Props) {
  const [amount, setAmount] = useState('100');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const value = parseInt(amount, 10);
    if (Number.isNaN(value) || value <= 0) return;
    await onSubmit(value);
  };

  return (
    <div className="modal-overlay" onClick={onClose} role="presentation">
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <h2>Contribute to {campaignTitle}</h2>
        <form onSubmit={handleSubmit}>
          <label>
            Amount (XLM)
            <input
              type="number"
              min={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </label>
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Submitting...' : 'Contribute'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
