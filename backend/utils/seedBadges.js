const Badge = require('../models/Badge');

const BADGES = [
  // ── Donor badges ─────────────────────────────────────────────────
  {
    name: 'First Donation',
    slug: 'donor-first-donation',
    description: 'You made your first food donation!',
    category: 'donor',
    tier: 'bronze',
    icon: '🥉',
    color: '#CD7F32',
    xpRequired: 0,
    criteria: 'Complete 1 donation',
    threshold: 1,
    statField: 'totalDonations',
  },
  {
    name: 'Regular Donor',
    slug: 'donor-regular',
    description: 'You have donated food 10 times — a true community pillar!',
    category: 'donor',
    tier: 'silver',
    icon: '🥈',
    color: '#C0C0C0',
    xpRequired: 100,
    criteria: 'Complete 10 donations',
    threshold: 10,
    statField: 'totalDonations',
  },
  {
    name: 'Food Hero',
    slug: 'donor-food-hero',
    description: 'You have donated food 50 times. You are a food hero!',
    category: 'donor',
    tier: 'gold',
    icon: '🥇',
    color: '#FFD700',
    xpRequired: 500,
    criteria: 'Complete 50 donations',
    threshold: 50,
    statField: 'totalDonations',
  },
  {
    name: 'Community Champion',
    slug: 'donor-community-champion',
    description: '100 donations — you are a champion of the community!',
    category: 'donor',
    tier: 'platinum',
    icon: '🏆',
    color: '#E5E4E2',
    xpRequired: 1000,
    criteria: 'Complete 100 donations',
    threshold: 100,
    statField: 'totalDonations',
  },
  {
    name: 'Legend',
    slug: 'donor-legend',
    description: '500 donations — you are a legend of food redistribution!',
    category: 'donor',
    tier: 'diamond',
    icon: '💎',
    color: '#B9F2FF',
    xpRequired: 5000,
    criteria: 'Complete 500 donations',
    threshold: 500,
    statField: 'totalDonations',
  },

  // ── Volunteer badges ─────────────────────────────────────────────
  {
    name: 'First Delivery',
    slug: 'volunteer-first-delivery',
    description: 'You completed your first food delivery!',
    category: 'volunteer',
    tier: 'bronze',
    icon: '🥉',
    color: '#CD7F32',
    xpRequired: 0,
    criteria: 'Complete 1 delivery',
    threshold: 1,
    statField: 'completedDeliveries',
  },
  {
    name: 'Reliable Courier',
    slug: 'volunteer-reliable-courier',
    description: '10 deliveries completed — the community can count on you!',
    category: 'volunteer',
    tier: 'silver',
    icon: '🥈',
    color: '#C0C0C0',
    xpRequired: 100,
    criteria: 'Complete 10 deliveries',
    threshold: 10,
    statField: 'completedDeliveries',
  },
  {
    name: 'Speed Demon',
    slug: 'volunteer-speed-demon',
    description: '50 deliveries completed with high efficiency!',
    category: 'volunteer',
    tier: 'gold',
    icon: '⚡',
    color: '#FFD700',
    xpRequired: 500,
    criteria: 'Complete 50 deliveries',
    threshold: 50,
    statField: 'completedDeliveries',
  },
  {
    name: 'Delivery Expert',
    slug: 'volunteer-delivery-expert',
    description: '100 deliveries and a 4.5+ star rating — exceptional service!',
    category: 'volunteer',
    tier: 'platinum',
    icon: '🌟',
    color: '#E5E4E2',
    xpRequired: 1000,
    criteria: 'Complete 100 deliveries with a 4.5+ rating',
    threshold: 100,
    statField: 'completedDeliveries',
  },
  {
    name: 'Elite Volunteer',
    slug: 'volunteer-elite',
    description: '500 deliveries — you are an elite volunteer!',
    category: 'volunteer',
    tier: 'diamond',
    icon: '💎',
    color: '#B9F2FF',
    xpRequired: 5000,
    criteria: 'Complete 500 deliveries',
    threshold: 500,
    statField: 'completedDeliveries',
  },

  // ── NGO badges ───────────────────────────────────────────────────
  {
    name: 'First Distribution',
    slug: 'ngo-first-distribution',
    description: 'Your NGO completed its first food distribution!',
    category: 'ngo',
    tier: 'bronze',
    icon: '🥉',
    color: '#CD7F32',
    xpRequired: 0,
    criteria: 'Serve 1 beneficiary',
    threshold: 1,
    statField: 'beneficiariesServed',
  },
  {
    name: 'Community Server',
    slug: 'ngo-community-server',
    description: '100 beneficiaries served — your impact is growing!',
    category: 'ngo',
    tier: 'silver',
    icon: '🤝',
    color: '#C0C0C0',
    xpRequired: 100,
    criteria: 'Serve 100 beneficiaries',
    threshold: 100,
    statField: 'beneficiariesServed',
  },
  {
    name: 'Hunger Fighter',
    slug: 'ngo-hunger-fighter',
    description: '1,000 beneficiaries served — fighting hunger at scale!',
    category: 'ngo',
    tier: 'gold',
    icon: '✊',
    color: '#FFD700',
    xpRequired: 500,
    criteria: 'Serve 1,000 beneficiaries',
    threshold: 1000,
    statField: 'beneficiariesServed',
  },
  {
    name: 'Impact Leader',
    slug: 'ngo-impact-leader',
    description: '10,000 beneficiaries served — a true impact leader!',
    category: 'ngo',
    tier: 'platinum',
    icon: '🏅',
    color: '#E5E4E2',
    xpRequired: 5000,
    criteria: 'Serve 10,000 beneficiaries',
    threshold: 10000,
    statField: 'beneficiariesServed',
  },
  {
    name: 'Lifesaver',
    slug: 'ngo-lifesaver',
    description: '100,000 beneficiaries served — you are saving lives!',
    category: 'ngo',
    tier: 'diamond',
    icon: '💎',
    color: '#B9F2FF',
    xpRequired: 50000,
    criteria: 'Serve 100,000 beneficiaries',
    threshold: 100000,
    statField: 'beneficiariesServed',
  },
];

/**
 * Idempotent seed — upserts all badge definitions on server start.
 * Safe to call multiple times; will not create duplicates.
 */
async function seedBadges() {
  try {
    const ops = BADGES.map((badge) => ({
      updateOne: {
        filter: { slug: badge.slug },
        update: { $setOnInsert: badge },
        upsert: true,
      },
    }));
    const result = await Badge.bulkWrite(ops, { ordered: false });
    const inserted = result.upsertedCount || 0;
    if (inserted > 0) {
      console.log(`✅ Seeded ${inserted} badge(s)`);
    }
  } catch (err) {
    console.error('Badge seed error:', err.message);
  }
}

module.exports = seedBadges;
