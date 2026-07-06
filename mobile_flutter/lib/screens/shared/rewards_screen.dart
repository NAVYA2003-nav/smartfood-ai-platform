import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/services/api_service.dart';
import '../../providers/auth_provider.dart';

// ── Providers ─────────────────────────────────────────────────────────────────

final _rewardsProvider = FutureProvider<Map<String, dynamic>>((ref) async {
  final api = ref.read(apiServiceProvider);
  final res = await api.getMyRewards();
  return res.data['data'] as Map<String, dynamic>? ?? res.data as Map<String, dynamic>;
});

final _badgesProvider = FutureProvider<List<Map<String, dynamic>>>((ref) async {
  final api = ref.read(apiServiceProvider);
  final res = await api.getBadges();
  final data = res.data['data'] as Map<String, dynamic>? ?? {};
  final badges = data['badges'] as List? ?? [];
  return badges.cast<Map<String, dynamic>>();
});

// ── Screen ────────────────────────────────────────────────────────────────────

class RewardsScreen extends ConsumerWidget {
  const RewardsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final cs = Theme.of(context).colorScheme;
    final rewardsAsync = ref.watch(_rewardsProvider);
    final badgesAsync = ref.watch(_badgesProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Row(
          children: [
            Text('🎖️', style: TextStyle(fontSize: 22)),
            SizedBox(width: 8),
            Text('Rewards', style: TextStyle(fontWeight: FontWeight.w800)),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () {
              ref.invalidate(_rewardsProvider);
              ref.invalidate(_badgesProvider);
            },
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(_rewardsProvider);
          ref.invalidate(_badgesProvider);
        },
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Points card
              rewardsAsync.when(
                loading: () => _PointsCardSkeleton(),
                error: (e, _) => _ErrorCard(
                  message: 'Could not load rewards',
                  onRetry: () => ref.invalidate(_rewardsProvider),
                ),
                data: (data) => _PointsCard(data: data),
              ),
              const SizedBox(height: 24),
              // Badges section
              badgesAsync.when(
                loading: () => _BadgesGridSkeleton(),
                error: (e, _) => _ErrorCard(
                  message: 'Could not load badges',
                  onRetry: () => ref.invalidate(_badgesProvider),
                ),
                data: (allBadges) => rewardsAsync.when(
                  loading: () => _BadgesGridSkeleton(),
                  error: (_, __) => const SizedBox.shrink(),
                  data: (rewardsData) {
                    final earnedIds = ((rewardsData['badges'] as List?) ?? [])
                        .map((b) => (b['badge'] as Map?)?['_id']?.toString() ?? b['_id']?.toString() ?? '')
                        .toSet();
                    return _BadgesSection(allBadges: allBadges, earnedIds: earnedIds);
                  },
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ── Points card ───────────────────────────────────────────────────────────────

class _PointsCard extends StatelessWidget {
  final Map<String, dynamic> data;
  const _PointsCard({required this.data});

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final points = data['impactScore'] ?? data['points'] ?? 0;
    final totalDonations = data['totalDonations'] ?? data['donations'] ?? 0;
    final tier = _getTier(points as int);
    final nextTier = _getNextTier(points);
    final progress = _getProgress(points);

    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [cs.primary, cs.secondary],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(24),
        boxShadow: [
          BoxShadow(
            color: cs.primary.withOpacity(0.3),
            blurRadius: 20,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Your Points',
                    style: TextStyle(color: Colors.white.withOpacity(0.8), fontSize: 14),
                  ),
                  Text(
                    '$points',
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 48,
                      fontWeight: FontWeight.w900,
                      letterSpacing: -1,
                    ),
                  ),
                ],
              ),
              _TierBadge(tier: tier),
            ],
          ),
          const SizedBox(height: 16),
          if (nextTier != null) ...[
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'Progress to $nextTier',
                  style: TextStyle(color: Colors.white.withOpacity(0.8), fontSize: 12),
                ),
                Text(
                  '${(progress * 100).toInt()}%',
                  style: TextStyle(color: Colors.white.withOpacity(0.8), fontSize: 12),
                ),
              ],
            ),
            const SizedBox(height: 6),
            ClipRRect(
              borderRadius: BorderRadius.circular(4),
              child: LinearProgressIndicator(
                value: progress,
                backgroundColor: Colors.white.withOpacity(0.2),
                valueColor: const AlwaysStoppedAnimation<Color>(Colors.white),
                minHeight: 6,
              ),
            ),
            const SizedBox(height: 16),
          ],
          Row(
            children: [
              _StatChip(icon: Icons.volunteer_activism, label: '$totalDonations', sublabel: 'contributions'),
              const SizedBox(width: 12),
              _StatChip(
                icon: Icons.emoji_events,
                label: '${(data['badges'] as List?)?.length ?? 0}',
                sublabel: 'badges earned',
              ),
            ],
          ),
        ],
      ),
    );
  }

  String _getTier(int points) {
    if (points >= 5000) return 'Diamond';
    if (points >= 2000) return 'Platinum';
    if (points >= 1000) return 'Gold';
    if (points >= 500) return 'Silver';
    return 'Bronze';
  }

  String? _getNextTier(int points) {
    if (points >= 5000) return null;
    if (points >= 2000) return 'Diamond';
    if (points >= 1000) return 'Platinum';
    if (points >= 500) return 'Gold';
    return 'Silver';
  }

  double _getProgress(int points) {
    if (points >= 5000) return 1.0;
    if (points >= 2000) return (points - 2000) / 3000;
    if (points >= 1000) return (points - 1000) / 1000;
    if (points >= 500) return (points - 500) / 500;
    return points / 500;
  }
}

class _TierBadge extends StatelessWidget {
  final String tier;
  const _TierBadge({required this.tier});

  Color get _color {
    switch (tier) {
      case 'Diamond': return const Color(0xFFB9F2FF);
      case 'Platinum': return const Color(0xFFE5E4E2);
      case 'Gold': return const Color(0xFFFFD700);
      case 'Silver': return const Color(0xFFC0C0C0);
      default: return const Color(0xFFCD7F32);
    }
  }

  String get _emoji {
    switch (tier) {
      case 'Diamond': return '💎';
      case 'Platinum': return '🏆';
      case 'Gold': return '🥇';
      case 'Silver': return '🥈';
      default: return '🥉';
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.15),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.white.withOpacity(0.3)),
      ),
      child: Column(
        children: [
          Text(_emoji, style: const TextStyle(fontSize: 28)),
          Text(
            tier,
            style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w700),
          ),
        ],
      ),
    );
  }
}

class _StatChip extends StatelessWidget {
  final IconData icon;
  final String label;
  final String sublabel;
  const _StatChip({required this.icon, required this.label, required this.sublabel});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.15),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: Colors.white, size: 16),
          const SizedBox(width: 6),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(label, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 16)),
              Text(sublabel, style: TextStyle(color: Colors.white.withOpacity(0.8), fontSize: 10)),
            ],
          ),
        ],
      ),
    );
  }
}

// ── Badges section ────────────────────────────────────────────────────────────

class _BadgesSection extends StatelessWidget {
  final List<Map<String, dynamic>> allBadges;
  final Set<String> earnedIds;

  const _BadgesSection({required this.allBadges, required this.earnedIds});

  @override
  Widget build(BuildContext context) {
    final earned = allBadges.where((b) => earnedIds.contains(b['_id']?.toString())).toList();
    final locked = allBadges.where((b) => !earnedIds.contains(b['_id']?.toString())).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (earned.isNotEmpty) ...[
          _SectionHeader(title: 'Earned Badges (${earned.length})', emoji: '✨'),
          const SizedBox(height: 12),
          _BadgesGrid(badges: earned, isLocked: false),
          const SizedBox(height: 24),
        ],
        if (locked.isNotEmpty) ...[
          _SectionHeader(title: 'Locked Badges (${locked.length})', emoji: '🔒'),
          const SizedBox(height: 12),
          _BadgesGrid(badges: locked, isLocked: true),
        ],
        if (allBadges.isEmpty)
          Center(
            child: Padding(
              padding: const EdgeInsets.all(32),
              child: Text(
                'No badges available yet',
                style: TextStyle(color: Colors.grey[500]),
              ),
            ),
          ),
      ],
    );
  }
}

class _SectionHeader extends StatelessWidget {
  final String title;
  final String emoji;
  const _SectionHeader({required this.title, required this.emoji});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Text(emoji, style: const TextStyle(fontSize: 18)),
        const SizedBox(width: 8),
        Text(
          title,
          style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
        ),
      ],
    );
  }
}

class _BadgesGrid extends StatelessWidget {
  final List<Map<String, dynamic>> badges;
  final bool isLocked;
  const _BadgesGrid({required this.badges, required this.isLocked});

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 3,
        childAspectRatio: 0.85,
        crossAxisSpacing: 12,
        mainAxisSpacing: 12,
      ),
      itemCount: badges.length,
      itemBuilder: (context, i) {
        final badge = badges[i];
        final icon = badge['icon'] as String? ?? '🏅';
        final name = badge['name'] as String? ?? 'Badge';
        final tier = badge['tier'] as String? ?? 'bronze';
        final threshold = badge['threshold'] as int? ?? 0;

        return GestureDetector(
          onTap: () => _showBadgeSheet(context, badge, isLocked),
          child: AnimatedOpacity(
            opacity: isLocked ? 0.45 : 1.0,
            duration: const Duration(milliseconds: 200),
            child: Container(
              decoration: BoxDecoration(
                color: isLocked ? cs.surfaceContainerHighest : cs.surface,
                borderRadius: BorderRadius.circular(16),
                border: isLocked ? null : Border.all(color: _tierColor(tier), width: 2),
                boxShadow: isLocked ? null : [
                  BoxShadow(
                    color: _tierColor(tier).withOpacity(0.2),
                    blurRadius: 8,
                    offset: const Offset(0, 3),
                  ),
                ],
              ),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Stack(
                    alignment: Alignment.center,
                    children: [
                      Text(icon, style: const TextStyle(fontSize: 36)),
                      if (isLocked)
                        const Positioned(
                          bottom: 0,
                          right: 0,
                          child: Text('🔒', style: TextStyle(fontSize: 14)),
                        ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    name,
                    textAlign: TextAlign.center,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                      color: isLocked ? Colors.grey : cs.onSurface,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    _capitalize(tier),
                    style: TextStyle(
                      fontSize: 10,
                      color: isLocked ? Colors.grey : _tierColor(tier),
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  Color _tierColor(String tier) {
    switch (tier) {
      case 'diamond': return const Color(0xFF00BCD4);
      case 'platinum': return const Color(0xFF9E9E9E);
      case 'gold': return const Color(0xFFFFD700);
      case 'silver': return const Color(0xFF90A4AE);
      default: return const Color(0xFFCD7F32);
    }
  }

  String _capitalize(String s) => s.isEmpty ? s : s[0].toUpperCase() + s.substring(1);

  void _showBadgeSheet(BuildContext context, Map<String, dynamic> badge, bool locked) {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (_) => _BadgeDetailSheet(badge: badge, isLocked: locked),
    );
  }
}

class _BadgeDetailSheet extends StatelessWidget {
  final Map<String, dynamic> badge;
  final bool isLocked;
  const _BadgeDetailSheet({required this.badge, required this.isLocked});

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final icon = badge['icon'] as String? ?? '🏅';
    final name = badge['name'] as String? ?? 'Badge';
    final tier = badge['tier'] as String? ?? 'bronze';
    final threshold = badge['threshold'] as int? ?? 0;
    final category = badge['category'] as String? ?? '';
    final statField = badge['statField'] as String? ?? '';

    return Container(
      margin: const EdgeInsets.all(16),
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: cs.surface,
        borderRadius: BorderRadius.circular(24),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(icon, style: const TextStyle(fontSize: 56)),
          const SizedBox(height: 12),
          Text(name, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
          const SizedBox(height: 4),
          Text(
            '${_capitalize(tier)} · ${_capitalize(category)}',
            style: TextStyle(color: cs.onSurface.withOpacity(0.6)),
          ),
          const SizedBox(height: 16),
          if (isLocked)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
              decoration: BoxDecoration(
                color: cs.surfaceContainerHighest,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Text(
                'Reach $threshold $statField to unlock',
                style: TextStyle(color: cs.onSurface.withOpacity(0.7), fontSize: 13),
              ),
            )
          else
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
              decoration: BoxDecoration(
                color: Colors.green.withOpacity(0.1),
                borderRadius: BorderRadius.circular(12),
              ),
              child: const Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(Icons.check_circle, color: Colors.green, size: 18),
                  SizedBox(width: 6),
                  Text('Earned!', style: TextStyle(color: Colors.green, fontWeight: FontWeight.w700)),
                ],
              ),
            ),
          const SizedBox(height: 8),
        ],
      ),
    );
  }

  String _capitalize(String s) => s.isEmpty ? s : s[0].toUpperCase() + s.substring(1);
}

// ── Skeletons & helpers ───────────────────────────────────────────────────────

class _PointsCardSkeleton extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      height: 180,
      decoration: BoxDecoration(
        color: Colors.grey.withOpacity(0.2),
        borderRadius: BorderRadius.circular(24),
      ),
    );
  }
}

class _BadgesGridSkeleton extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 3,
        childAspectRatio: 0.85,
        crossAxisSpacing: 12,
        mainAxisSpacing: 12,
      ),
      itemCount: 9,
      itemBuilder: (_, __) => Container(
        decoration: BoxDecoration(
          color: Colors.grey.withOpacity(0.15),
          borderRadius: BorderRadius.circular(16),
        ),
      ),
    );
  }
}

class _ErrorCard extends StatelessWidget {
  final String message;
  final VoidCallback onRetry;
  const _ErrorCard({required this.message, required this.onRetry});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.red.withOpacity(0.08),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Row(
        children: [
          const Icon(Icons.error_outline, color: Colors.red),
          const SizedBox(width: 12),
          Expanded(child: Text(message)),
          TextButton(onPressed: onRetry, child: const Text('Retry')),
        ],
      ),
    );
  }
}
