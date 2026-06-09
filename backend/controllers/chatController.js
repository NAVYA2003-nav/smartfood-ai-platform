const asyncHandler = require('express-async-handler');
const https = require('https');
const User = require('../models/User');
const Donation = require('../models/Donation');
const Delivery = require('../models/Delivery');

const SYSTEM_PROMPT = `You are SmartFood AI Assistant — an expert, empathetic AI chatbot for SmartFood AI, India's leading food redistribution platform.

Platform overview:
- Donors (restaurants, hotels, caterers) donate surplus food via the platform
- NGOs and trusts request food for beneficiaries — matched by AI using location, urgency, and capacity
- Volunteers pick up and deliver donations with live GPS tracking
- Zero commission platform — 100% free for everyone
- Powered by Google Gemini AI, real-time Socket.io, and a Leaflet live map

Your capabilities:
- Help users navigate the platform (donate, register, track, manage)
- Answer questions about donation status, delivery ETAs, and live tracking
- Explain AI matching logic and platform impact
- Provide food waste reduction advice and hunger statistics
- Help troubleshoot account and technical issues

Tone: warm, concise, action-oriented. Never say "I cannot access real-time data" — use the live context provided. Format lists with bullet points. Bold key terms with **markdown**.`;

/* ── Fetch live platform context for Gemini ─────────────────────── */
async function buildLiveContext(message, user) {
  const msg = message.toLowerCase();
  const ctx = [];

  try {
    // Donation status queries — inject user's actual donations
    if (user && /donation|status|my food|donated|pending|delivered/.test(msg)) {
      const donations = await Donation.find({ donor: user._id })
        .sort({ createdAt: -1 }).limit(5)
        .select('foodName status quantity unit createdAt')
        .lean();
      if (donations.length) {
        ctx.push(`User's recent donations: ${donations.map((d) =>
          `${d.foodName} (${d.quantity} ${d.unit || 'servings'}) — ${d.status.replace(/_/g, ' ')}`
        ).join('; ')}`);
      }
    }

    // Delivery queries
    if (user && /delivery|eta|pickup|transit|volunteer/.test(msg)) {
      const delivery = await Delivery.findOne({
        status: { $in: ['assigned', 'picked_up', 'in_transit'] },
        $or: [{ volunteer: user._id }],
      }).sort({ updatedAt: -1 }).select('status estimatedDeliveryTime').lean();
      if (delivery) {
        ctx.push(`Active delivery for user: status=${delivery.status.replace(/_/g, ' ')}`);
      }
    }

    // NGO queries
    if (/ngo|food bank|charity|trust|organisation/.test(msg)) {
      const ngos = await User.find({ role: 'ngo', isActive: true, approvalStatus: 'approved' })
        .select('name ngoProfile.organizationName')
        .limit(6).lean();
      if (ngos.length) {
        ctx.push(`Active NGOs on platform: ${ngos.map((n) => n.ngoProfile?.organizationName || n.name).join(', ')}`);
      }
    }

    // Volunteer count
    if (/volunteer|available|deliver/.test(msg)) {
      const count = await User.countDocuments({
        role: 'volunteer', isActive: true,
        approvalStatus: 'approved', 'volunteerProfile.isAvailable': true,
      });
      ctx.push(`Available volunteers right now: ${count}`);
    }

    // Platform stats
    if (/stats|impact|meals|how many|total|numbers/.test(msg)) {
      const [totalDonations, delivered] = await Promise.all([
        Donation.countDocuments(),
        Delivery.countDocuments({ status: 'delivered' }),
      ]);
      ctx.push(`Platform stats: ${totalDonations} total donations, ${delivered} deliveries completed, ~${delivered * 12} meals served`);
    }
  } catch {
    // Context fetch failure is non-fatal — Gemini still answers without it
  }

  return ctx.join('\n');
}

/* ── Gemini API — primary intelligence engine ───────────────────── */
async function geminiAnswer(message, userCtx, liveCtx, history = []) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const contents = [];

  // Inject up to last 10 history messages (5 turns) for conversation continuity
  for (const msg of history.slice(-10)) {
    contents.push({ role: msg.role === 'user' ? 'user' : 'model', parts: [{ text: msg.text }] });
  }

  // On first turn (or always), prepend full system context
  const contextBlock = [
    SYSTEM_PROMPT,
    `\nUser context: ${userCtx}`,
    liveCtx ? `\nLive platform data:\n${liveCtx}` : '',
  ].filter(Boolean).join('');

  const userMessage = contents.length === 0 ? `${contextBlock}\n\nUser: ${message}` : message;
  contents.push({ role: 'user', parts: [{ text: userMessage }] });

  const bodyStr = JSON.stringify({
    contents,
    systemInstruction: contents.length > 1 ? { parts: [{ text: contextBlock }] } : undefined,
    generationConfig: {
      maxOutputTokens: 400,
      temperature: 0.65,
      topP: 0.9,
    },
    safetySettings: [
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
      { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
    ],
  });

  return new Promise((resolve) => {
    const req = https.request(
      {
        hostname: 'generativelanguage.googleapis.com',
        path: `/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(bodyStr) },
      },
      (res) => {
        let raw = '';
        res.on('data', (c) => (raw += c));
        res.on('end', () => {
          try {
            const data = JSON.parse(raw);
            const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
            resolve(text?.trim() || null);
          } catch { resolve(null); }
        });
      }
    );
    req.on('error', () => resolve(null));
    req.setTimeout(10000, () => { req.destroy(); resolve(null); });
    req.write(bodyStr);
    req.end();
  });
}

/* ── Rule-based fallback (only when Gemini unavailable) ─────────── */
async function ruleBasedFallback(message, user) {
  const msg = message.toLowerCase();

  if (/nearest ngo|find ngo|ngo near/.test(msg)) {
    const ngos = await User.find({ role: 'ngo', isActive: true, approvalStatus: 'approved' })
      .select('name ngoProfile.organizationName').limit(5).lean();
    if (!ngos.length) return 'No active NGOs found at the moment.';
    const list = ngos.map((n) => `• **${n.ngoProfile?.organizationName || n.name}**`).join('\n');
    return `Active NGOs on the platform:\n${list}\n\nOpen the **NGO Map** for location-aware matching.`;
  }

  if (/donation status|my donation|track donation/.test(msg) && user) {
    const donations = await Donation.find({ donor: user._id }).sort({ createdAt: -1 }).limit(3)
      .select('foodName status').lean();
    if (!donations.length) return "No donations yet. Go to **Donate Food** to get started!";
    return `Your recent donations:\n${donations.map((d) => `• ${d.foodName} — **${d.status.replace(/_/g, ' ')}**`).join('\n')}`;
  }

  if (/how to donate|start donating/.test(msg)) {
    return 'To donate food:\n1. Log in as a **Donor**\n2. Click **Donate Food**\n3. Fill in food details + pickup location\n4. Submit — our AI instantly matches you to the nearest NGO!';
  }

  if (/payment|donate money|sponsor/.test(msg)) {
    return 'To sponsor meals, click **Donate Money** on the homepage. ₹10 = 1 meal. You\'ll receive a PDF receipt and impact certificate.';
  }

  if (/certificate|recognition/.test(msg)) {
    return 'Download your **Impact Certificate** from your **Profile** page. Certificates are auto-generated with your donation history and a QR verification seal.';
  }

  if (/contact|support|help/.test(msg)) {
    return 'For support, email **support@smartfoodai.com** or use the in-app **Report Issue** button. We respond within 24 hours.';
  }

  if (/food waste|mission|about/.test(msg)) {
    return 'SmartFood AI was built to solve India\'s food waste crisis — **40% of food is wasted** while 200M go hungry. Our AI connects surplus food to those who need it in real time, at zero cost.';
  }

  return null;
}

// POST /api/chat
// Body: { message: string, history?: Array<{ role: 'user'|'assistant', text: string }> }
exports.chat = asyncHandler(async (req, res) => {
  const { message, history } = req.body;
  if (!message?.trim()) {
    return res.status(400).json({ success: false, message: 'Message is required' });
  }

  const user = req.user || null;
  const conversationHistory = Array.isArray(history) ? history : [];

  // Build user context
  let userCtx = 'Public visitor (not logged in).';
  if (user) {
    const roleLabel = { donor: 'Food Donor', ngo: 'NGO Partner', volunteer: 'Delivery Volunteer', admin: 'Platform Admin' }[user.role] || user.role;
    userCtx = `Logged-in ${roleLabel} named "${user.name}". Email: ${user.email}.`;
    if (user.role === 'donor') {
      userCtx += ` Total donations: ${user.donorProfile?.totalDonations || 0}, meals saved: ${user.donorProfile?.mealsSaved || 0}.`;
    }
  }

  // Fetch live data to inject into Gemini context
  const liveCtx = await buildLiveContext(message, user);

  // 1) Gemini — primary engine (with live context injection)
  const geminiReply = await geminiAnswer(message, userCtx, liveCtx, conversationHistory);
  if (geminiReply) {
    return res.json({ success: true, data: { reply: geminiReply, source: 'gemini' } });
  }

  // 2) Rule-based fallback (when Gemini key absent or quota exceeded)
  const ruleReply = await ruleBasedFallback(message, user);
  if (ruleReply) {
    return res.json({ success: true, data: { reply: ruleReply, source: 'rule' } });
  }

  // 3) Static fallback
  res.json({
    success: true,
    data: {
      reply: "I'm having trouble connecting right now. Please try again in a moment. I can help with: **donation status**, **NGO finder**, **delivery tracking**, **platform how-to**, and **food waste tips**.",
      source: 'fallback',
    },
  });
});
