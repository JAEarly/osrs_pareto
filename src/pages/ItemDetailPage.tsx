import { useParams } from 'react-router-dom';
import { usePrices } from '../state/PriceContext';

export default function ItemDetailPage() {
  const { name } = useParams<{ name: string }>();
  const item = decodeURIComponent(name ?? '');
  const { loading, error } = usePrices();

  if (loading) return <div className="status">Loading GE prices…</div>;
  if (error) return <div className="status error">{error}</div>;

  return (
    <div className="status">
      Strategy breakdown for <strong>{item}</strong> coming soon.
    </div>
  );
}
