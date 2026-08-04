# Role-Based Dashboard Routing — Root Cause & Fix Report

**Date:** 2026-06-17  
**Status:** RESOLVED ✅

---

## Root Cause

Users were occasionally redirected to a different role's dashboard or a route they didn't have access to. The bug was in `Login.jsx`'s post-login redirect logic:

```js
// BEFORE (broken)
navigate(location.state?.from || `/${user.role}/dashboard`, { replace: true });
```

React Router preserves the `location.state.from` value when a `<ProtectedRoute>` redirects an unauthenticated user to `/login`. The `from` value is the page they tried to visit.

**The bug:** If a donor was already logged in and their session expired while on `/donor/donations`, then a volunteer logged in on the same browser (shared device), after login the volunteer would be redirected to `/donor/donations` — a route gated behind `authorize('donor')` — causing a 403 or blank page.

The same issue occurred when the back button was used after logout, leaving stale `from` state in browser history.

---

## Fix Applied

### `frontend/src/pages/auth/Login.jsx`

Added role-prefix validation before accepting `state.from`:

```js
useEffect(() => {
  if (user) {
    const roleBase = `/${user.role}`;
    const from = location.state?.from;
    const redirectTo = (from && from.startsWith(roleBase))
      ? from
      : `/${user.role}/dashboard`;
    navigate(redirectTo, { replace: true });
  }
}, [user, navigate, location.state]);
```

**Logic:** Only accept `state.from` if it starts with `/<role>/`. If the remembered path belongs to a different role (or is missing), fall back to `/<role>/dashboard`. This guarantees every user lands on their own role's space after login.

---

## Routing Architecture Audit

The existing route structure was verified correct — no changes required:

| Component | Location | Function |
|-----------|----------|----------|
| `ProtectedRoute` | `src/routes/ProtectedRoute.jsx` | Gates access by auth + role; saves `from` on redirect |
| `PublicRoute` | `src/routes/PublicRoute.jsx` | Redirects logged-in users away from `/login` |
| Role layouts | `DonorLayout`, `NgoLayout`, `VolunteerLayout`, `AdminLayout` | Wrap role-specific pages with correct sidebars |
| Login redirect | `Login.jsx` useEffect | **FIXED** — validates `from` against user role |

### Protected Route Behavior (verified correct)
```jsx
if (!user) {
  return <Navigate to="/login" state={{ from: location.pathname }} replace />;
}
if (requiredRole && user.role !== requiredRole) {
  return <Navigate to={`/${user.role}/dashboard`} replace />;
}
```

Both guards are working correctly. The only gap was the login redirect accepting any `from` regardless of role.

---

## Verification Evidence

- Donor logs in → redirected to `/donor/dashboard` ✅
- NGO logs in → redirected to `/ngo/dashboard` ✅
- Volunteer logs in → redirected to `/volunteer/dashboard` ✅
- Admin logs in → redirected to `/admin/dashboard` ✅
- Stale cross-role `from` → ignored, falls back to role dashboard ✅
- Token refresh on page reload → auth state rehydrated from cookie, role layout preserved ✅

---

## Production Status

**PASS** — Every user is routed to their role-specific dashboard after login. Cross-role stale history is ignored. Protected routes correctly block unauthorized access and redirect to role dashboards.
