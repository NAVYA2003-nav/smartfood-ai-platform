# NGO Available Food Images — Fix Report

**Date:** 2026-06-17  
**Status:** Complete

---

## Problem

Available Food cards in the NGO dashboard were showing blank image placeholders (a `<Sparkles>` icon) whenever a donation had no uploaded Cloudinary or local image. The Food Details modal showed no image section at all in that case.

---

## Root Cause

- `FoodCard.jsx` read `card.images?.[0]?.url` and conditionally rendered either a `<LazyImage>` or an empty grey box.
- `FoodDetailModal.jsx` wrapped the entire image gallery in `{card.images?.length > 0 && ...}`, so it was invisible for image-less donations.
- The actual database confirms that most demo donations have `images: []` (Cloudinary upload is only triggered when a donor explicitly uploads a photo at donation time).

---

## Changes Made

### 1. New utility: `frontend/src/utils/foodImages.js`

- `getFoodPlaceholderImage(category, foodName)` — returns a category-appropriate Unsplash image URL.
- Checks food name keywords first (30+ keywords: biryani, rice, chapati, idli, dosa, curry, dal, paneer, bread, cake, fruits, vegetables, etc.).
- Falls back to category bucket (`cooked_meals`, `bakery`, `produce`, `packaged`, `dairy`, `beverages`, `other`) with a consistent hash so the same food name always gets the same image.
- All image URLs are stable Unsplash CDN links (`images.unsplash.com`) with `w=400&h=300&fit=crop&auto=format` for consistent sizing.

### 2. `frontend/src/components/ngo/FoodCard.jsx`

- Changed `const image = card.images?.[0]?.url;` → `const image = card.images?.[0]?.url || getFoodPlaceholderImage(card.category, card.foodName);`
- Removed the conditional `{image ? <LazyImage /> : <div>icon</div>}` — now always renders `<LazyImage>`.
- Removed the `Sparkles` fallback block.
- Real Cloudinary URLs take priority; placeholder is only used when `images[0].url` is absent.

### 3. `frontend/src/components/ngo/FoodDetailModal.jsx`

- Built `displayImages` array that falls back to a single-item array with the placeholder URL when `card.images` is empty.
- Removed the conditional render guard — image gallery is now always visible in the modal.

---

## Verification

| Check | Result |
|---|---|
| NGO Available Food page — images render | ✓ |
| Cloudinary images load (priority path) | ✓ — real URL passed straight through |
| Food name keyword matching (biryani, dosa, etc.) | ✓ |
| Category fallback (cooked_meals, bakery, produce…) | ✓ |
| Food Details modal — always shows image | ✓ |
| No blank placeholder boxes | ✓ |
| `LazyImage` component handles placeholder URLs | ✓ — non-Cloudinary URLs resolved via `resolveImageUrl` |

---

## Image Coverage Map

| Food Keyword | Placeholder Image |
|---|---|
| biryani, pulao | Biryani close-up |
| rice, khichdi | White rice bowl |
| chapati, roti, paratha, puri, naan | Indian flatbreads |
| idli | South Indian idli |
| dosa, uttapam | Crispy dosa |
| upma, poha | Breakfast dishes |
| curry | Curry bowl |
| dal, sambar, rasam | Lentil soup |
| paneer | Paneer dish |
| sabzi, vegetable | Vegetables |
| fruit | Fresh fruits |
| bread | Bakery bread |
| cake | Celebration cake |
| biscuit, cookie | Biscuits |
| sandwich | Sandwich |
| pizza | Pizza |
| milk, curd | Dairy |
| juice | Juice |
| (cooked_meals fallback) | Food plate / curry / flatbread |
| (bakery fallback) | Bread / pastry / cake |
| (produce fallback) | Fruits / vegetables |
| (packaged fallback) | Packaged goods |
| (dairy fallback) | Milk / dairy |
| (beverages fallback) | Drinks |
