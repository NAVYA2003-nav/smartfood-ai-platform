import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useSelector } from 'react-redux';
import api from '../../services/api';
import { useToast } from '../../components/common/Toast';
import Navbar from '../../components/common/Navbar';
import Footer from '../../components/common/Footer';
import Spinner from '../../components/common/Spinner';

const PRESETS = [
  { amount: 10,   label: '₹10',    desc: 'Feed 1 person',        emoji: '🍱' },
  { amount: 50,   label: '₹50',    desc: 'Feed 5 people',        emoji: '👨‍👩‍👧' },
  { amount: 100,  label: '₹100',   desc: 'Feed 10 people',       emoji: '🏠' },
  { amount: 500,  label: '₹500',   desc: 'Feed a family of 50',  emoji: '🌳' },
  { amount: 1000, label: '₹1,000', desc: 'Sponsor an NGO meal',  emoji: '🏥' },
  { amount: 5000, label: '₹5,000', desc: 'Feed 500 people',      emoji: '🌍' },
];

const PURPOSES = [
  { value: 'food_donation',       label: 'Food Donation',        icon: '🍽️' },
  { value: 'ngo_fundraise',      label: 'NGO Fundraise',        icon: '🏢' },
  { value: 'sponsor_meals',      label: 'Sponsor Meals',        icon: '🤝' },
  { value: 'monthly_subscription', label: 'Monthly Support',    icon: '📅' },
];

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (document.getElementById('rzp-script')) return resolve(true);
    const s = document.createElement('script');
    s.id = 'rzp-script';
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

const STATS_FALLBACK = [
  { label: 'Meals Funded', value: '2.4M+', emoji: '🍱' },
  { label: 'Donors', value: '8,500+', emoji: '❤️' },
  { label: 'NGOs Supported', value: '320+', emoji: '🏢' },
];

export default function DonateMoney() {
  const toast = useToast();
  const navigate = useNavigate();
  const user = useSelector((s) => s.auth.user);
  const [selected, setSelected] = useState(100);
  const [custom, setCustom] = useState('');
  const [purpose, setPurpose] = useState('food_donation');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [platformStats, setPlatformStats] = useState(STATS_FALLBACK);

  const downloadReceipt = async (paymentId) => {
    setDownloadingId(paymentId);
    try {
      const res = await api.get(`/payments/receipt/${paymentId}`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `receipt-${paymentId.slice(-8)}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Could not download receipt');
    } finally {
      setDownloadingId(null);
    }
  };

  const amount = custom ? parseInt(custom, 10) : selected;
  const meals = Math.floor(amount / 10);

  useEffect(() => {
    api.get('/stats').then(({ data }) => {
      const d = data.data || data;
      const fmt = (n) => n >= 1000000 ? `${(n / 1000000).toFixed(1)}M+` : n >= 1000 ? `${(n / 1000).toFixed(0)}K+` : `${n}+`;
      setPlatformStats([
        { label: 'Meals Funded', value: fmt(d.mealsSaved || 0), emoji: '🍱' },
        { label: 'Donors', value: `${(d.totalDonors || 0).toLocaleString()}+`, emoji: '❤️' },
        { label: 'NGOs Supported', value: `${d.totalNGOs || 0}+`, emoji: '🏢' },
      ]);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return;
    setTimeout(() => setHistoryLoading(true), 0);
    api.get('/payments/history?limit=5')
      .then(({ data }) => setHistory(data.data.payments || []))
      .catch(() => {})
      .finally(() => setHistoryLoading(false));
  }, [user]);

  const handleDonate = async () => {
    if (!amount || amount < 1) return toast.warning('Enter a valid amount');
    if (!user) { navigate('/login'); return; }

    setLoading(true);
    try {
      const { data: orderData } = await api.post('/payments/create-order', { amount, purpose });

      // Demo mode (no Razorpay keys)
      if (orderData.demo) {
        toast.success(`Demo payment recorded! ${orderData.data.mealsSponsored} meals sponsored.`);
        setHistory((prev) => [orderData.data.payment, ...prev].slice(0, 5));
        return;
      }

      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) { toast.error('Payment gateway failed to load'); return; }

      const { orderId, keyId, paymentId, currency } = orderData.data;

      const rzp = new window.Razorpay({
        key: keyId,
        amount: amount * 100,
        currency,
        name: 'SmartFood AI',
        description: `${PURPOSES.find((p) => p.value === purpose)?.label} — ${meals} meal${meals !== 1 ? 's' : ''}`,
        order_id: orderId,
        prefill: { name: user?.name, email: user?.email },
        theme: { color: '#E23744' },
        handler: async (response) => {
          try {
            await api.post('/payments/verify', {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              paymentId,
            });
            toast.success(`Payment successful! You've sponsored ${meals} meal${meals !== 1 ? 's' : ''} 🎉`);
            // Refresh history
            const { data: hist } = await api.get('/payments/history?limit=5');
            setHistory(hist.data.payments || []);
          } catch {
            toast.error('Payment verification failed. Contact support.');
          }
        },
      });
      rzp.open();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Payment failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-light dark:bg-surface-dark">
      <Navbar />
      <div className="mx-auto max-w-5xl px-4 pt-32 pb-20">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-12">
          <span className="inline-block text-5xl mb-4">💝</span>
          <h1 className="section-heading">Make a Difference Today</h1>
          <p className="section-subheading mx-auto">Every rupee you donate feeds someone in need. Your generosity powers the SmartFood AI mission.</p>
        </motion.div>

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Donation panel */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="lg:col-span-2 glass-card p-8">
            {/* Purpose */}
            <h2 className="mb-4 text-base font-bold text-secondary-900 dark:text-white">Choose cause</h2>
            <div className="mb-6 grid grid-cols-2 gap-3">
              {PURPOSES.map((p) => (
                <button
                  key={p.value}
                  onClick={() => setPurpose(p.value)}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left text-sm font-medium transition-all ${purpose === p.value ? 'border-primary bg-primary/10 text-primary' : 'border-secondary-200 dark:border-white/10 text-secondary-700 dark:text-slate-300 hover:border-primary/50'}`}
                >
                  <span className="text-xl">{p.icon}</span> {p.label}
                </button>
              ))}
            </div>

            {/* Amount presets */}
            <h2 className="mb-4 text-base font-bold text-secondary-900 dark:text-white">Select amount</h2>
            <div className="mb-4 grid grid-cols-3 gap-3">
              {PRESETS.map((p) => (
                <button
                  key={p.amount}
                  onClick={() => { setSelected(p.amount); setCustom(''); }}
                  className={`rounded-xl border p-3 text-center transition-all ${!custom && selected === p.amount ? 'border-primary bg-primary/10 text-primary' : 'border-secondary-200 dark:border-white/10 text-secondary-700 dark:text-slate-300 hover:border-primary/50'}`}
                >
                  <p className="text-base font-bold">{p.emoji} {p.label}</p>
                  <p className="text-xs text-secondary-500 dark:text-slate-400">{p.desc}</p>
                </button>
              ))}
            </div>

            {/* Custom amount */}
            <div className="mb-6 relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-secondary-500 font-semibold">₹</span>
              <input
                type="number"
                min="1"
                placeholder="Enter custom amount"
                value={custom}
                onChange={(e) => { setCustom(e.target.value); setSelected(0); }}
                className="input-field pl-8"
              />
            </div>

            {/* Impact preview */}
            {amount > 0 && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-6 rounded-xl bg-success/10 border border-success/20 px-4 py-3 flex items-center gap-3">
                <span className="text-2xl">🌱</span>
                <div>
                  <p className="text-sm font-semibold text-success-700 dark:text-success-400">Your ₹{amount.toLocaleString()} will sponsor</p>
                  <p className="text-lg font-bold text-success-600 dark:text-success">{meals} meal{meals !== 1 ? 's' : ''} for those in need</p>
                </div>
              </motion.div>
            )}

            <button onClick={handleDonate} disabled={loading || !amount} className="btn-primary w-full text-base py-4">
              {loading ? <Spinner /> : null}
              {loading ? 'Processing…' : `Donate ₹${amount?.toLocaleString() || '—'}`}
            </button>

            <p className="mt-3 text-center text-xs text-secondary-400 dark:text-slate-500">
              Secured by Razorpay · Tax receipt generated automatically
            </p>
          </motion.div>

          {/* Stats + history */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }} className="flex flex-col gap-6">
            <div className="glass-card p-6">
              <h3 className="mb-4 font-bold text-secondary-900 dark:text-white text-sm">Platform Impact</h3>
              {platformStats.map((s) => (
                <div key={s.label} className="flex items-center gap-3 py-2.5 border-b border-secondary-100 dark:border-white/5 last:border-0">
                  <span className="text-xl">{s.emoji}</span>
                  <div>
                    <p className="font-bold text-secondary-900 dark:text-white text-sm">{s.value}</p>
                    <p className="text-xs text-secondary-500">{s.label}</p>
                  </div>
                </div>
              ))}
            </div>

            {user && (
              <div className="glass-card p-6">
                <h3 className="mb-4 font-bold text-secondary-900 dark:text-white text-sm">Your Donations</h3>
                {historyLoading ? (
                  <div className="flex justify-center py-4"><Spinner /></div>
                ) : history.length === 0 ? (
                  <p className="text-sm text-secondary-400 dark:text-slate-500 text-center py-4">No donations yet</p>
                ) : (
                  history.map((p) => (
                    <div key={p._id} className="flex items-center justify-between py-2.5 border-b border-secondary-100 dark:border-white/5 last:border-0 gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-secondary-700 dark:text-slate-200">₹{p.amount}</p>
                        <p className="text-[10px] text-secondary-400">{p.purpose?.replace(/_/g, ' ')}</p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <span className={`badge ${p.status === 'paid' ? 'badge-success' : 'badge-warning'} text-[10px]`}>
                          {p.status}
                        </span>
                        {p.status === 'paid' && (
                          <button
                            onClick={() => downloadReceipt(p._id)}
                            disabled={downloadingId === p._id}
                            title="Download receipt"
                            className="text-[10px] text-primary hover:text-primary/80 font-semibold disabled:opacity-50"
                          >
                            {downloadingId === p._id ? '…' : '⬇ PDF'}
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </motion.div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
