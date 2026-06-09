const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const Donation = require('../models/Donation');
const Delivery = require('../models/Delivery');

const SYSTEM_PROMPT = `You are SmartFood AI Assistant — an expert, empathetic chatbot for SmartFood AI, a food redistribution platform operating across India.

Platform overview:
- Donors (restaurants, hotels, caterers) donate surplus food
- NGOs and trusts request food for beneficiaries
- Volunteers pick up and deliver donations
- AI engine matches donations to the nearest NGO by location, urgency, and capacity
- Live GPS tracking for all deliveries
- Zero commission — 100% free

You help users with:
- Navigating the platform (how to donate, register, manage donations)
- Donation status and tracking
- Delivery ETAs and live map guidance
- Finding NGOs or volunteers
- Hunger hotspot data and impact statistics
- Payment and certificate queries
- General food waste reduction advice

Tone: warm, concise, action-oriented. Respond in 1-3 sentences unless the question requires step-by-step guidance. Format lists with bullet points. Bold important terms with **asterisks**.`;

/* ── Rule-based intent handler (no API key needed) ──────────────── */
async function ruleBasedAnswer(message, user) {
  const msg = message.toLowerCase();

  if (/nearest ngo|find ngo|ngo near|close ngo/.test(msg)) {
    const ngos = await User.find({ role: 'ngo', isActive: true, approvalStatus: 'approved' })
      .select('name ngoProfile.organizationName location')
      .limit(5)
      .lean();
    if (!ngos.length) return 'No active NGOs found at the moment.';
    const list = ngos.map((n) => `• **${n.ngoProfile?.organizationName || n.name}**`).join('\n');
    return `Here are active NGOs on the platform:\n${list}\n\nOpen the **NGO Map** on your dashboard for location-aware matching with real distances.`;
  }

  if (/donation status|my donation|track donation/.test(msg)) {
    if (!user) return 'Please **log in** to check your donation status.';
    const donations = await Donation.find({ donor: user._id })
      .sort({ createdAt: -1 })
      .limit(3)
      .select('foodName status createdAt')
      .lean();
    if (!donations.length) return "You haven't made any donations yet. Go to **Donate Food** to get started!";
    const list = donations.map((d) => `• ${d.foodName} — **${d.status.replace(/_/g, ' ')}**`).join('\n');
    return `Your 3 most recent donations:\n${list}\n\nSee the full list in **My Donations**.`;
  }

  if (/delivery eta|delivery time|when will|how long/.test(msg)) {
    if (!user) return 'Please **log in** to check delivery status.';
    const delivery = await Delivery.findOne({
      status: { $in: ['assigned', 'picked_up', 'on_the_way'] },
      $or: [{ volunteer: user._id }, { donation: { $exists: true } }],
    })
      .sort({ updatedAt: -1 })
      .select('status estimatedPickupTime estimatedDeliveryTime')
      .lean();
    if (!delivery) return 'No active delivery found for your account right now.';
    return `Current delivery status: **${delivery.status.replace(/_/g, ' ')}**. Check the **Live Map** on your dashboard for real-time GPS tracking.`;
  }

  if (/hunger hotspot|high demand|food scarcity|most needed/.test(msg)) {
    const hotspots = await User.aggregate([
      { $match: { role: 'ngo', approvalStatus: 'approved' } },
      { $group: { _id: '$location.address', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 4 },
    ]);
    if (!hotspots.length) return 'Heatmap data is being generated. Check the **Heatmap** tab in the NGO dashboard.';
    const list = hotspots.map((h) => `• ${h._id || 'Unknown area'} (${h.count} NGOs active)`).join('\n');
    return `High-demand areas by NGO concentration:\n${list}\n\nVisit the **Heatmap** for a full AI-powered visualization.`;
  }

  if (/volunteer available|find volunteer|who can deliver/.test(msg)) {
    const count = await User.countDocuments({
      role: 'volunteer',
      isActive: true,
      approvalStatus: 'approved',
      'volunteerProfile.isAvailable': true,
    });
    return `There are currently **${count} available volunteers** on the platform. Use the **volunteer assignment** feature in the NGO dashboard to request one.`;
  }

  if (/how to donate|start donating|how do i donate/.test(msg)) {
    return 'To donate food:\n1. Create a **Donor** account (or log in)\n2. Click **Donate Food** on your dashboard\n3. Fill in food details, quantity, expiry time, and pickup location\n4. Submit — our **AI engine** instantly matches your donation to the nearest eligible NGO!';
  }

  if (/how to register|sign up|create account/.test(msg)) {
    return 'Registration is free and takes 2 minutes:\n1. Click **Register** → choose your role (Donor, NGO, or Volunteer)\n2. Fill in your details and set your location\n3. NGOs and Volunteers are approved within 24 hours\n4. Donors can start donating immediately after signup!';
  }

  if (/certificate|impact certificate|recognition/.test(msg)) {
    return 'You can download your **Impact Certificate** from the **Profile** page. Certificates are auto-generated in PDF with your total donations, meals served, and a QR-verified seal.';
  }

  if (/payment|donate money|sponsor meal/.test(msg)) {
    return 'To sponsor meals financially, click **Donate Money** on the homepage or your dashboard. ₹10 sponsors 1 meal. You\'ll receive a receipt and a **GST-eligible certificate**.';
  }

  if (/contact|support|help|issue|problem/.test(msg)) {
    return 'For support, visit your **Profile** page or email **support@smartfoodai.com**. Our team responds within 24 hours. For urgent issues, use the in-app **Report Issue** button.';
  }

  if (/food waste|why|mission|impact|about/.test(msg)) {
    return 'SmartFood AI was built to solve India\'s food waste crisis — **40% of food is wasted** while 200M people go hungry daily. Our AI connects surplus food directly to those who need it, in real time, at zero cost to anyone.';
  }

  return null;
}

/* ── Gemini API handler with multi-turn conversation history ────── */
async function geminiAnswer(message, userContext, history = []) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const https = require('https');

  // Build multi-turn contents array for Gemini
  const contents = [];

  // Inject up to last 8 history messages (4 turns) for context
  const recentHistory = history.slice(-8);
  for (const msg of recentHistory) {
    contents.push({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.text }],
    });
  }

  // Current user message — prepend system prompt on first turn
  const userText = contents.length === 0
    ? `${SYSTEM_PROMPT}\n\nUser context: ${userContext}\n\nUser: ${message}`
    : message;

  contents.push({ role: 'user', parts: [{ text: userText }] });

  const bodyStr = JSON.stringify({
    contents,
    generationConfig: {
      maxOutputTokens: 350,
      temperature: 0.6,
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
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(bodyStr),
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => {
          try {
            const data = JSON.parse(raw);
            const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
            resolve(text?.trim() || null);
          } catch {
            resolve(null);
          }
        });
      }
    );
    req.on('error', () => resolve(null));
    req.setTimeout(8000, () => { req.destroy(); resolve(null); });
    req.write(bodyStr);
    req.end();
  });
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

  // Rule-based first — instant, no quota
  const ruleAnswer = await ruleBasedAnswer(message, user);
  if (ruleAnswer) {
    return res.json({ success: true, data: { reply: ruleAnswer, source: 'rule' } });
  }

  // Build rich context for Gemini
  let userContext = 'Public visitor.';
  if (user) {
    const roleLabel = { donor: 'Food Donor', ngo: 'NGO Partner', volunteer: 'Delivery Volunteer', admin: 'Platform Admin' }[user.role] || user.role;
    const donorStats = user.role === 'donor'
      ? ` Total donations: ${user.donorProfile?.totalDonations || 0}, meals saved: ${user.donorProfile?.mealsSaved || 0}.`
      : '';
    userContext = `Logged-in user. Role: ${roleLabel}. Name: ${user.name}.${donorStats}`;
  }

  const geminiReply = await geminiAnswer(message, userContext, conversationHistory);
  if (geminiReply) {
    return res.json({ success: true, data: { reply: geminiReply, source: 'gemini' } });
  }

  // Static fallback
  res.json({
    success: true,
    data: {
      reply: "I'm having trouble connecting right now. I can help with: **nearest NGOs**, **donation status**, **delivery ETAs**, **hunger hotspots**, and **volunteer availability**. What would you like to know?",
      source: 'fallback',
    },
  });
});
