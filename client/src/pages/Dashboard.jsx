import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user, logout, loadUser } = useAuth();
  const [household, setHousehold] = useState(null);
  const [bills, setBills] = useState([]);
  const [balances, setBalances] = useState([]);
  const [simplifiedPlan, setSimplifiedPlan] = useState([]);
  const [pendingSettlements, setPendingSettlements] = useState([]);

  const [flatName, setFlatName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    if (!user?.householdId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [hRes, bRes, balRes] = await Promise.all([
        api.get(`/households/${user.householdId}`),
        api.get('/bills'),
        api.get(`/households/${user.householdId}/balances`),
      ]);
      setHousehold(hRes.data.household);
      setBills(bRes.data.bills);
      setBalances(balRes.data.balances);
      setSimplifiedPlan(balRes.data.simplifiedPlan);
      setPendingSettlements(balRes.data.pendingSettlements);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user?.householdId]);

  const handleCreateHousehold = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/households', { name: flatName });
      await loadUser();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create household');
    }
  };

  const handleJoinHousehold = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/households/join', { inviteCode });
      await loadUser();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not join household');
    }
  };

  const handleRecordPayment = async (toUserId, amount) => {
    try {
      await api.post('/settlements', { toUser: toUserId, amount });
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record payment');
    }
  };

  const handleConfirmPayment = async (settlementId) => {
    try {
      await api.patch(`/settlements/${settlementId}/confirm`);
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to confirm payment');
    }
  };

  const handleDeleteBill = async (id) => {
    try {
      await api.delete(`/bills/${id}`);
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete bill');
    }
  };

  if (loading) return <p style={{ padding: '2rem' }}>Loading dashboard...</p>;

  return (
    <div style={{ maxWidth: 900, margin: '2rem auto', padding: '0 1rem' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Flatmate Hub</h1>
          <p>Welcome, {user?.name}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          {user?.householdId && <Link to="/add-bill">+ Add Bill</Link>}
          <button onClick={logout}>Logout</button>
        </div>
      </header>

      {error && <p style={{ color: '#ff5555' }}>{error}</p>}

      {!user?.householdId ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginTop: '2rem' }}>
          <form onSubmit={handleCreateHousehold} style={{ border: '1px solid #333', padding: '1.5rem' }}>
            <h3>Create a New Flat / PG</h3>
            <input
              type="text"
              placeholder="e.g. Indiranagar 2BHK"
              value={flatName}
              onChange={(e) => setFlatName(e.target.value)}
              required
            />
            <button type="submit" style={{ marginLeft: '0.5rem' }}>Create</button>
          </form>

          <form onSubmit={handleJoinHousehold} style={{ border: '1px solid #333', padding: '1.5rem' }}>
            <h3>Join with Invite Code</h3>
            <input
              type="text"
              placeholder="6-char code"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              maxLength={6}
              required
            />
            <button type="submit" style={{ marginLeft: '0.5rem' }}>Join</button>
          </form>
        </div>
      ) : (
        <>
          <section style={{ border: '1px solid #333', padding: '1rem', marginTop: '1.5rem' }}>
            <h2>{household?.name}</h2>
            <p>Invite Code: <strong>{household?.inviteCode}</strong></p>
          </section>

          <section style={{ marginTop: '1.5rem' }}>
            <h3>Net Balances</h3>
            <ul>
              {balances.map((b) => (
                <li key={b.user.id}>
                  <strong>{b.user.name}:</strong>{' '}
                  {b.netBalance > 0
                    ? `is owed ₹${b.netBalance.toFixed(2)}`
                    : b.netBalance < 0
                    ? `owes ₹${Math.abs(b.netBalance).toFixed(2)}`
                    : 'settled up'}
                </li>
              ))}
            </ul>
          </section>

          <section style={{ marginTop: '1.5rem' }}>
            <h3>Simplified Settlement Plan</h3>
            {simplifiedPlan.length === 0 ? (
              <p>Everyone is settled up!</p>
            ) : (
              <ul>
                {simplifiedPlan.map((tx, idx) => (
                  <li key={idx}>
                    {tx.fromUser.name} pays <strong>₹{tx.amount.toFixed(2)}</strong> to {tx.toUser.name}{' '}
                    {tx.fromUser.id === user.id && (
                      <button onClick={() => handleRecordPayment(tx.toUser.id, tx.amount)}>
                        Mark Paid
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {pendingSettlements.length > 0 && (
            <section style={{ marginTop: '1.5rem' }}>
              <h3>Pending Confirmations</h3>
              <ul>
                {pendingSettlements.map((s) => (
                  <li key={s._id}>
                    {s.fromUser.name} marked ₹{s.amount.toFixed(2)} paid to {s.toUser.name}{' '}
                    {s.toUser._id === user.id && (
                      <button onClick={() => handleConfirmPayment(s._id)}>Confirm Received</button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section style={{ marginTop: '1.5rem' }}>
            <h3>Recent Bills</h3>
            {bills.length === 0 ? (
              <p>No bills yet. Click "+ Add Bill" to log your first shared expense.</p>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th align="left">Title</th>
                    <th align="left">Category</th>
                    <th align="left">Paid By</th>
                    <th align="right">Amount</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {bills.map((bill) => (
                    <tr key={bill._id}>
                      <td>{bill.title}</td>
                      <td>{bill.category}</td>
                      <td>{bill.paidBy?.name}</td>
                      <td align="right">₹{bill.totalAmount.toFixed(2)}</td>
                      <td align="right">
                        <button onClick={() => handleDeleteBill(bill._id)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
    </div>
  );
}