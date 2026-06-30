import { type FormEvent, useState } from 'react';

interface Props {
  onSubmit: (title: string, description: string, goal: number) => Promise<void>;
  onClose: () => void;
  loading?: boolean;
}

export function CreateCampaignModal({ onSubmit, onClose, loading }: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [goal, setGoal] = useState('1000');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const goalNum = parseInt(goal, 10);
    if (!title.trim() || !description.trim() || Number.isNaN(goalNum) || goalNum <= 0) return;
    await onSubmit(title.trim(), description.trim(), goalNum);
  };

  return (
    <div className="modal-overlay" onClick={onClose} role="presentation">
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <h2>Create Campaign</h2>
        <form onSubmit={handleSubmit}>
          <label>
            Title
            <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={64} />
          </label>
          <label>
            Description
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              maxLength={256}
              rows={3}
            />
          </label>
          <label>
            Goal (XLM)
            <input
              type="number"
              min={1}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              required
            />
          </label>
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
