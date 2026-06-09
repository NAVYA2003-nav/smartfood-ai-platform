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
  const msg = message.toLowerCase().trim();

  // Greetings — always answer so the chatbot is never silent
  if (/^(hi|hello|hey|namaste|good\s*(morning|evening|afternoon)|howdy|yo|sup)\b/.test(msg)) {
    const greeting = user ? `Hi **${user.name.split(' ')[0]}**` : 'Hello there';
    return `${greeting}! 👋 I'm the SmartFood AI assistant. I can help you with:\n\n• **Donate food** or **find donations**\n• Check your **donation status**\n• Find the nearest **NGO**\n• Learn about **delivery tracking**\n• Platform **statistics and impact**\n\nWhat would you like to know?`;
  }

  // Platform stats
  if (/stats|impact|how many|total|numbers|meals served|platform/.test(msg)) {
    const [totalDonations, deliveries] = await Promise.all([
      Donation.countDocuments(),
      Delivery.countDocuments({ status: 'delivered' }),
    ]);
    const ngos = await User.countDocuments({ role: 'ngo', isActive: true, approvalStatus: 'approved' });
    return `📊 **Platform Impact:**\n• **${totalDonations}** total food donations\n• **${deliveries}** successful deliveries\n• **${deliveries * 12}** meals served to beneficiaries\n• **${ngos}** active NGO partners\n\nAll zero-commission. Every rupee of food goes directly to those in need.`;
  }

  // NGO finder
  if (/nearest ngo|find ngo|ngo near|list ngo|ngos/.test(msg)) {
    const ngos = await User.find({ role: 'ngo', isActive: true, approvalStatus: 'approved' })
      .select('name ngoProfile.organizationName ngoProfile.capacity').limit(6).lean();
    if (!ngos.length) return 'No active NGOs found at the moment. Check back soon!';
    const list = ngos.map((n) => `• **${n.ngoProfile?.organizationName || n.name}** — capacity: ${n.ngoProfile?.capacity || 'N/A'} meals/day`).join('\n');
    return `Active NGOs on the platform:\n${list}\n\nOpen the **NGO Map** on your dashboard for geo-matched recommendations.`;
  }

  // Donation status
  if (/donation status|my donation|track donation|donated/.test(msg) && user) {
    const donations = await Donation.find({ donor: user._id }).sort({ createdAt: -1 }).limit(5)
      .select('foodName status estimatedMeals createdAt').lean();
    if (!donations.length) return "You haven't made any donations yet. Go to **Donate Food** to get started!";
    const list = donations.map((d) => `• **${d.foodName}** — ${d.status.replace(/_/g, ' ')} (${d.estimatedMeals} meals)`).join('\n');
    return `Your recent donations:\n${list}\n\nVisit your **Dashboard** to see full details and track deliveries.`;
  }

  // Delivery / ETA
  if (/delivery|eta|pickup|transit|volunteer|track/.test(msg)) {
    const count = await User.countDocuments({ role: 'volunteer', isActive: true, 'volunteerProfile.isAvailable': true });
    const active = await Delivery.countDocuments({ status: { $in: ['assigned', 'picked_up', 'on_the_way'] } });
    return `🚴 **Delivery Status:**\n• **${count}** volunteers currently available\n• **${active}** active deliveries in progress\n\nAverage delivery time is **45–90 minutes** from pickup. Volunteers share live GPS during transit.`;
  }

  // How to donate food
  if (/how to donate|start donating|register donor|become donor/.test(msg)) {
    return '**How to donate food:**\n1. Log in as a **Donor** (or create an account)\n2. Click **Donate Food** on your dashboard\n3. Fill in food details, quantity, expiry, and pickup location\n4. Submit — our AI instantly matches you to the nearest NGO!\n5. A volunteer is assigned automatically for pickup\n\nThe whole process takes less than **2 minutes**. 🍱';
  }

  // Payment / sponsorship
  if (/payment|donate money|sponsor|rupee|₹|money/.test(msg)) {
    return '💝 **Sponsor Meals:**\n• Click **Donate Money** from the landing page\n• ₹10 = 1 meal for a beneficiary\n• ₹100 feeds 10 people\n• ₹1,000 sponsors an NGO meal for 100 beneficiaries\n\nYou\'ll receive an auto-generated **PDF receipt** and an **Impact Certificate** after each donation.';
  }

  // Certificate
  if (/certificate|recognition|badge|award/.test(msg)) {
    return '🏆 **Impact Certificates:**\nDownload your **Impact Certificate** from your **Profile** page. Each certificate includes:\n• Total food donated\n• Meals saved count\n• A unique QR verification code\n• Your impact score\n\nCertificates are generated as professional PDFs and can be shared on LinkedIn.';
  }

  // Hunger / food waste / mission
  if (/food waste|mission|about|hunger|problem|why/.test(msg)) {
    return '🌍 **Our Mission:**\nSmartFood AI was built to solve India\'s food waste crisis:\n• **40% of food** produced in India is wasted\n• **200 million people** go to bed hungry every night\n• Most surplus food comes from restaurants, hotels & events\n\nOur AI connects surplus food donors to the nearest NGOs in **real time**, at **zero commission**. Every plate shared saves a life.';
  }

  // NGO / volunteer registration
  if (/register ngo|join ngo|become volunteer|join volunteer|sign up/.test(msg)) {
    return '**Joining SmartFood AI:**\n• **Donors:** Register instantly — no approval needed\n• **NGOs:** Register → verify email → wait for admin approval (usually 24 hours)\n• **Volunteers:** Register → verify email → get approved → start delivering!\n\nAll accounts are free. Go to **Register** to create your account.';
  }

  // Support / contact
  if (/contact|support|help|issue|problem|bug/.test(msg)) {
    return '🆘 **Need Help?**\n• Email: **support@smartfoodai.com**\n• Response time: within **24 hours**\n• Use the **Report Issue** button in your dashboard for urgent issues\n\nFor account-related help (email verification, approval), contact admin directly.';
  }

  // Catch-all that still gives a useful answer
  return `I'm here to help with SmartFood AI! 🍱\n\nYou can ask me about:\n• **Donation status** or how to donate food\n• **Finding NGOs** near you\n• **Delivery tracking** and ETAs\n• **Platform stats** and impact\n• **Payment** and meal sponsorship\n• **Registration** and getting started\n\nWhat would you like to know?`;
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
