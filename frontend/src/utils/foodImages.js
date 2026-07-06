// Placeholder images for food donation cards when no uploaded image exists.
// Checks food name keywords first, then falls back to category.

const CATEGORY_IMAGES = {
  cooked_meals: [
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=300&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1455619452474-d2be8b1070cd?w=400&h=300&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&h=300&fit=crop&auto=format',
  ],
  bakery: [
    'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&h=300&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1517433670267-08bbd4be890f?w=400&h=300&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&h=300&fit=crop&auto=format',
  ],
  produce: [
    'https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=400&h=300&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&h=300&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1498579397066-22750a3cb424?w=400&h=300&fit=crop&auto=format',
  ],
  packaged: [
    'https://images.unsplash.com/photo-1534483509719-3feaee7c30da?w=400&h=300&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=400&h=300&fit=crop&auto=format',
  ],
  dairy: [
    'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&h=300&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&h=300&fit=crop&auto=format',
  ],
  beverages: [
    'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400&h=300&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400&h=300&fit=crop&auto=format',
  ],
  other: [
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=300&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&h=300&fit=crop&auto=format',
  ],
};

const FOOD_NAME_KEYWORDS = [
  ['biryani', 'https://images.unsplash.com/photo-1563379091339-03246963d57a?w=400&h=300&fit=crop&auto=format'],
  ['pulao', 'https://images.unsplash.com/photo-1563379091339-03246963d57a?w=400&h=300&fit=crop&auto=format'],
  ['rice', 'https://images.unsplash.com/photo-1516684732162-798a0062be99?w=400&h=300&fit=crop&auto=format'],
  ['khichdi', 'https://images.unsplash.com/photo-1516684732162-798a0062be99?w=400&h=300&fit=crop&auto=format'],
  ['chapati', 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&h=300&fit=crop&auto=format'],
  ['roti', 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&h=300&fit=crop&auto=format'],
  ['paratha', 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&h=300&fit=crop&auto=format'],
  ['puri', 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&h=300&fit=crop&auto=format'],
  ['naan', 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&h=300&fit=crop&auto=format'],
  ['idli', 'https://images.unsplash.com/photo-1645177628172-a94c1f96debb?w=400&h=300&fit=crop&auto=format'],
  ['dosa', 'https://images.unsplash.com/photo-1630383249896-424e482df921?w=400&h=300&fit=crop&auto=format'],
  ['uttapam', 'https://images.unsplash.com/photo-1630383249896-424e482df921?w=400&h=300&fit=crop&auto=format'],
  ['upma', 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=300&fit=crop&auto=format'],
  ['poha', 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=300&fit=crop&auto=format'],
  ['curry', 'https://images.unsplash.com/photo-1455619452474-d2be8b1070cd?w=400&h=300&fit=crop&auto=format'],
  ['dal', 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400&h=300&fit=crop&auto=format'],
  ['sambar', 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400&h=300&fit=crop&auto=format'],
  ['rasam', 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400&h=300&fit=crop&auto=format'],
  ['paneer', 'https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?w=400&h=300&fit=crop&auto=format'],
  ['sabzi', 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&h=300&fit=crop&auto=format'],
  ['vegetable', 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&h=300&fit=crop&auto=format'],
  ['fruit', 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=400&h=300&fit=crop&auto=format'],
  ['bread', 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&h=300&fit=crop&auto=format'],
  ['cake', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&h=300&fit=crop&auto=format'],
  ['biscuit', 'https://images.unsplash.com/photo-1517433670267-08bbd4be890f?w=400&h=300&fit=crop&auto=format'],
  ['cookie', 'https://images.unsplash.com/photo-1517433670267-08bbd4be890f?w=400&h=300&fit=crop&auto=format'],
  ['sandwich', 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=400&h=300&fit=crop&auto=format'],
  ['pizza', 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400&h=300&fit=crop&auto=format'],
  ['milk', 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&h=300&fit=crop&auto=format'],
  ['curd', 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&h=300&fit=crop&auto=format'],
  ['juice', 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400&h=300&fit=crop&auto=format'],
];

const hashIndex = (str, len) => {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h) % len;
};

/**
 * Returns a placeholder image URL when no uploaded image is available.
 * Matches food name keywords first; falls back to category bucket.
 */
export const getFoodPlaceholderImage = (category, foodName = '') => {
  const lower = foodName.toLowerCase();
  for (const [keyword, url] of FOOD_NAME_KEYWORDS) {
    if (lower.includes(keyword)) return url;
  }
  const bucket = CATEGORY_IMAGES[category] || CATEGORY_IMAGES.other;
  return bucket[hashIndex(foodName || category || 'food', bucket.length)];
};
