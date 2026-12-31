import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function AddBill() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [members, setMembers] = useState([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('utility');
  const [totalAmount, setTotalAmount] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user?.householdId) return;
    api.get(`/households/${user.householdId}`).then(({ data }) => {
      setMembers(data.household.members);
    });
  }, [user?.householdId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const total = Number(totalAmount);
    if (!total || total <= 0 || members.length === 0) {
      setError('Enter a valid amount greater than 0');
      return;
    }

    // Equal split in paise so rounding never breaks total validation
    const totalPaise = Math.round(total * 100);
    const baseShare = Math.floor(totalPaise / members.length);
    let remainder = totalPaise - baseShare * members.length;

    const splits = members.map((m) => {
      const sharePaise = baseShare + (remainder > 0 ? 1 : 0);
      if (remainder > 0) remainder--;
      return { userId: m._id, amount: Number((sharePaise / 100).toFixed(2)) };
    });

    setSubmitting(true);
    try {
      await api.post('/bills', {
        title,
        category,
        totalAmount: total,
        splitType: 'equal',
        splits,
      });
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add bill');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 500, margin: '3rem auto', padding: '2rem', border: '1px solid #333' }}>
      <h2>Add Shared Bill</h2>
      {error && <p style={{ color: '#ff5555' }}>{error}</p>}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <input
          type="text"
          placeholder="Bill title (e.g. Bescom Electricity)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="rent">Rent</option>
          <option value="utility">Utility</option>
          <option value="maid">Maid / Cook</option>
          <option value="grocery">Grocery</option>
          <option value="other">Other</option>
        </select>
        <input
          type="number"
          step="0.01"
          min="0.01"
          placeholder="Total Amount (₹)"
          value={totalAmount}
          onChange={(e) => setTotalAmount(e.target.value)}
          required
        />
        <p style={{ fontSize: '0.9rem' }}>
          Split equally across {members.length} member{members.length === 1 ? '' : 's'}.
        </p>
        <button type="submit" disabled={submitting}>
          {submitting ? 'Saving...' : 'Save Bill'}
        </button>
        <Link to="/">Cancel</Link>
      </form>
    </div>
  );
}