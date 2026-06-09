const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const Donation = require('../models/Donation');
const Delivery = require('../models/Delivery');

/* ── Rule-based intent handler (no API key needed) ──────────────── */
async function ruleBasedAnswer(message, user) {
  const msg = message.toLowerCase();

  if (/nearest ngo|find ngo|ngo near|close ngo/.test(msg)) {
    const ngos = await User.find({ role: 'ngo', isActive: true, approvalStatus: 'approved' })
      .select('name ngoProfile.organizationName location')
      .limit(5)
      .lean();
    if (!ngos.length) return 'No active NGOs found at the moment.';
    const list = ngos.map((n) => `• ${n.ngoProfile?.organizationName || n.name}`).join('\n');
    return `Here are some active NGOs on the platform:\n${list}\n\nOpen the NGO map on your dashboard for location-aware matching.`;
  }

  if (/donation status|my donation|track donation/.test(msg)) {
    if (!user) return 'Please log in to check your donation status.';
    const donations = await Donation.find({ donor: user._id })
      .sort({ createdAt: -1 })
      .limit(3)
      .select('title status createdAt')
      .lean();
    if (!donations.length) return "You haven't made any donations yet. Go to **Donate Food** to get started!";
    const list = donations.map((d) => `• ${d.title} — **${d.status.replace(/_/g, ' ')}**`).join('\n');
    return `Your recent donations:\n${list}`;
  }

  if (/delivery eta|delivery time|when will|how long/.test(msg)) {
    if (!user) return 'Please log in to check delivery status.';
    const delivery = await Delivery.findOne({
      status: { $in: ['assigned', 'picked_up', 'on_the_way'] },
      $or: [{ volunteer: user._id }, { donation: { $exists: true } }],
    })
      .sort({ updatedAt: -1 })
      .select('status estimatedPickupTime estimatedDeliveryTime')
      .lean();
    if (!delivery) return 'No active delivery found for your account.';
    return `Current delivery status: **${delivery.status.replace(/_/g, ' ')}**. Check the live map on your dashboard for real-time tracking.`;
  }

  if (/hunger hotspot|high demand|food scarcity|most needed/.test(msg)) {
    const hotspots = await User.aggregate([
      { $match: { role: 'ngo', approvalStatus: 'approved' } },
      { $group: { _id: '$location.address', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 4 },
    ]);
    if (!hotspots.length) return 'Heatmap data is being generated. Check the Heatmap tab in the NGO dashboard.';
    const list = hotspots.map((h) => `• ${h._id || 'Unknown area'} (${h.count} NGOs)`).join('\n');
    return `High-demand areas by NGO concentration:\n${list}\n\nVisit the **Heatmap** for a full visualization.`;
  }

  if (/volunteer available|find volunteer|who can deliver/.test(msg)) {
    const count = await User.countDocuments({
      role: 'volunteer',
      isActive: true,
      approvalStatus: 'approved',
      'volunteerProfile.isAvailable': true,
    });
    return `There are currently **${count} available volunteers** on the platform. Use the volunteer assignment feature in the NGO dashboard.`;
  }

  if (/how to donate|register|sign up|start/.test(msg)) {
    return 'To donate food:\n1. Create a **Donor** account\n2. Go to **Donate Food**\n3. Fill in food details, quantity, and pickup location\n4. Submit — our AI matches your donation to the nearest NGO automatically!';
  }

  if (/contact|support|help|issue/.test(msg)) {
    return 'For support, visit your profile page or email **support@smartfoodai.com**. Our team responds within 24 hours.';
  }

  return null;
}

/* ── Gemini API handler ─────────────────────────────────────────── */
async function geminiAnswer(message, context) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const https = require('https');
  const body = JSON.stringify({
    contents: [{ parts: [{ text: `You are SmartFood AI Assistant — a helpful chatbot for a food redistribution platform. Answer concisely in 1-3 sentences. Context: ${context}\n\nUser: ${message}` }] }],
    generationConfig: { maxOutputTokens: 200, temperature: 0.5 },
  });

  return new Promise((resolve) => {
    const req = https.request(
      {
        hostname: 'generativelanguage.googleapis.com',
        path: `/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
      },
      (res) => {
        let raw = '';
        res.on('data', (c) => (raw += c));
        res.on('end', () => {
          try {
            const d = JSON.parse(raw);
            resolve(d?.candidates?.[0]?.content?.parts?.[0]?.text || null);
          } catch {
            resolve(null);
          }
        });
      }
    );
    req.on('error', () => resolve(null));
    req.setTimeout(6000, () => { req.destroy(); resolve(null); });
    req.write(body);
    req.end();
  });
}

// POST /api/chat
exports.chat = asyncHandler(async (req, res) => {
  const { message } = req.body;
  if (!message?.trim()) {
    return res.status(400).json({ success: false, message: 'Message is required' });
  }

  const user = req.user || null;

  // Try rule-based first (fast, no quota)
  const ruleAnswer = await ruleBasedAnswer(message, user);
  if (ruleAnswer) {
    return res.json({ success: true, data: { reply: ruleAnswer, source: 'rule' } });
  }

  // Try Gemini
  const context = user
    ? `User role: ${user.role}. Platform: food redistribution connecting donors, NGOs, and volunteers.`
    : 'Public user. Platform: food redistribution connecting donors, NGOs, and volunteers.';

  const geminiReply = await geminiAnswer(message, context);
  if (geminiReply) {
    return res.json({ success: true, data: { reply: geminiReply, source: 'gemini' } });
  }

  // Fallback
  res.json({
    success: true,
    data: {
      reply: "I'm not sure about that, but I can help with: nearest NGOs, donation status, delivery ETAs, hunger hotspots, and volunteer availability. What would you like to know?",
      source: 'fallback',
    },
  });
});
