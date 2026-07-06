import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../providers/auth_provider.dart';
import '../../core/services/api_service.dart';

// ── Providers ─────────────────────────────────────────────────────────────────

final _leaderboardProvider = FutureProvider.family<List<Map<String, dynamic>>, ({String role, String period})>(
  (ref, args) async {
    final api = ref.read(apiServiceProvider);
    final res = await api.getLeaderboard(role: args.role, period: args.period);
    final data = res.data['data'] as Map<String, dynamic>? ?? {};
    final entries = data['entries'] as List? ?? data['leaderboard'] as List? ?? [];
    return entries.cast<Map<String, dynamic>>();
  },
);

// ── Screen ────────────────────────────────────────────────────────────────────

class LeaderboardScreen extends ConsumerStatefulWidget {
  const LeaderboardScreen({super.key});

  @override
  ConsumerState<LeaderboardScreen> createState() => _LeaderboardScreenState();
}

class _LeaderboardScreenState extends ConsumerState<LeaderboardScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tab;
  String _period = 'all-time';

  static const _roles = ['donor', 'volunteer', 'ngo'];
  static const _roleLabels = ['Donors', 'Volunteers', 'NGOs'];
  static const _periods = [
    ('all-time', 'All Time'),
    ('monthly', 'This Month'),
    ('weekly', 'This Week'),
  ];

  @override
  void initState() {
    super.initState();
    _tab = TabController(length: 3, vsync: this);
    _tab.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _tab.dispose();
    super.dispose();
  }

  String get _currentRole => _roles[_tab.index];

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final authUser = ref.watch(authProvider).user;

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            const Text('🏆', style: TextStyle(fontSize: 22)),
            const SizedBox(width: 8),
            const Text('Leaderboard', style: TextStyle(fontWeight: FontWeight.w800)),
          ],
        ),
        bottom: TabBar(
          controller: _tab,
          tabs: _roleLabels.map((l) => Tab(text: l)).toList(),
          indicatorColor: cs.primary,
          labelColor: cs.primary,
          unselectedLabelColor: cs.onSurface.withOpacity(0.5),
        ),
      ),
      body: Column(
        children: [
          // Period filter chips
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: _periods.map((p) {
                  final selected = _period == p.$1;
                  return Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: FilterChip(
                      label: Text(p.$2),
                      selected: selected,
                      onSelected: (_) => setState(() => _period = p.$1),
                      selectedColor: cs.primaryContainer,
                      checkmarkColor: cs.primary,
                    ),
                  );
                }).toList(),
              ),
            ),
          ),
          Expanded(
            child: TabBarView(
              controller: _tab,
              children: _roles.map((role) =>
                _LeaderboardList(
                  role: role,
                  period: _period,
                  currentUserId: authUser?.id,
                ),
              ).toList(),
            ),
          ),
        ],
      ),
    );
  }
}

// ── List widget ───────────────────────────────────────────────────────────────

class _LeaderboardList extends ConsumerWidget {
  final String role;
  final String period;
  final String? currentUserId;

  const _LeaderboardList({
    required this.role,
    required this.period,
    this.currentUserId,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final key = (role: role, period: period);
    final async = ref.watch(_leaderboardProvider(key));

    return async.when(
      loading: () => ListView.builder(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        itemCount: 8,
        itemBuilder: (_, i) => _SkeletonRow(i),
      ),
      error: (e, _) => Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.wifi_off, size: 48, color: Colors.grey),
            const SizedBox(height: 12),
            Text('Could not load leaderboard', style: TextStyle(color: Colors.grey[600])),
            const SizedBox(height: 12),
            ElevatedButton(
              onPressed: () => ref.invalidate(_leaderboardProvider(key)),
              child: const Text('Retry'),
            ),
          ],
        ),
      ),
      data: (entries) {
        if (entries.isEmpty) {
          return Center(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Text('🏅', style: TextStyle(fontSize: 48)),
                const SizedBox(height: 12),
                Text(
                  'No data for this period yet',
                  style: TextStyle(color: Colors.grey[600], fontSize: 15),
                ),
              ],
            ),
          );
        }
        return RefreshIndicator(
          onRefresh: () async => ref.invalidate(_leaderboardProvider(key)),
          child: ListView.builder(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
            itemCount: entries.length,
            itemBuilder: (context, i) {
              final e = entries[i];
              final rank = (e['rank'] as int?) ?? i + 1;
              final user = e['user'] as Map<String, dynamic>? ?? {};
              final name = (user['name'] as String?) ?? 'Unknown';
              final userId = (user['_id'] as String?) ?? '';
              final isMe = userId == currentUserId;
              final score = e['score'] ?? e['totalDonations'] ?? e['completedDeliveries'] ?? e['beneficiariesServed'] ?? 0;
              final metric = _metricLabel(role, e);

              return _RankCard(
                rank: rank,
                name: name,
                score: score,
                metric: metric,
                isMe: isMe,
                role: role,
                entry: e,
              );
            },
          ),
        );
      },
    );
  }

  String _metricLabel(String role, Map<String, dynamic> e) {
    switch (role) {
      case 'donor':
        final meals = e['metrics']?['meals'] ?? e['mealsSaved'] ?? 0;
        return '$meals meals saved';
      case 'volunteer':
        final rating = (e['metrics']?['rating'] ?? e['rating'] ?? 0.0);
        return '${(rating as num).toStringAsFixed(1)} ★';
      case 'ngo':
        final beneficiaries = e['metrics']?['beneficiaries'] ?? e['beneficiariesServed'] ?? 0;
        return '$beneficiaries people helped';
      default:
        return '';
    }
  }
}

// ── Rank card ─────────────────────────────────────────────────────────────────

class _RankCard extends StatelessWidget {
  final int rank;
  final String name;
  final dynamic score;
  final String metric;
  final bool isMe;
  final String role;
  final Map<String, dynamic> entry;

  const _RankCard({
    required this.rank,
    required this.name,
    required this.score,
    required this.metric,
    required this.isMe,
    required this.role,
    required this.entry,
  });

  Color get _rankColor {
    if (rank == 1) return const Color(0xFFFFD700);
    if (rank == 2) return const Color(0xFFC0C0C0);
    if (rank == 3) return const Color(0xFFCD7F32);
    return Colors.grey.shade400;
  }

  String get _rankEmoji {
    if (rank == 1) return '🥇';
    if (rank == 2) return '🥈';
    if (rank == 3) return '🥉';
    return '#$rank';
  }

  String get _initials {
    final parts = name.trim().split(' ');
    if (parts.length >= 2) return '${parts[0][0]}${parts[1][0]}'.toUpperCase();
    return name.isNotEmpty ? name[0].toUpperCase() : '?';
  }

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final scoreLabel = _scoreLabel();

    return AnimatedContainer(
      duration: const Duration(milliseconds: 200),
      margin: const EdgeInsets.only(bottom: 10),
      decoration: BoxDecoration(
        color: isMe ? cs.primaryContainer.withOpacity(0.5) : cs.surface,
        borderRadius: BorderRadius.circular(16),
        border: isMe ? Border.all(color: cs.primary, width: 2) : null,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.04),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
        leading: rank <= 3
            ? Text(_rankEmoji, style: const TextStyle(fontSize: 28))
            : Container(
                width: 36,
                height: 36,
                decoration: BoxDecoration(
                  color: _rankColor.withOpacity(0.15),
                  shape: BoxShape.circle,
                ),
                child: Center(
                  child: Text(
                    '#$rank',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: _rankColor,
                    ),
                  ),
                ),
              ),
        title: Row(
          children: [
            CircleAvatar(
              radius: 18,
              backgroundColor: cs.primaryContainer,
              child: Text(
                _initials,
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                  color: cs.primary,
                ),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Text(
                        name,
                        style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
                      ),
                      if (isMe) ...[
                        const SizedBox(width: 6),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                          decoration: BoxDecoration(
                            color: cs.primary,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: const Text('You', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w700)),
                        ),
                      ],
                    ],
                  ),
                  Text(metric, style: TextStyle(fontSize: 12, color: cs.onSurface.withOpacity(0.6))),
                ],
              ),
            ),
          ],
        ),
        trailing: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Text(
              scoreLabel,
              style: TextStyle(
                fontWeight: FontWeight.w800,
                fontSize: 16,
                color: rank <= 3 ? _rankColor : cs.onSurface,
              ),
            ),
            Text(
              _scoreUnit(),
              style: TextStyle(fontSize: 10, color: cs.onSurface.withOpacity(0.5)),
            ),
          ],
        ),
      ),
    );
  }

  String _scoreLabel() {
    final s = score is int ? score : (score as num).toInt();
    if (s >= 1000) return '${(s / 1000).toStringAsFixed(1)}k';
    return s.toString();
  }

  String _scoreUnit() {
    switch (role) {
      case 'donor': return 'donations';
      case 'volunteer': return 'deliveries';
      case 'ngo': return 'meals given';
      default: return 'score';
    }
  }
}

// ── Skeleton row ──────────────────────────────────────────────────────────────

class _SkeletonRow extends StatelessWidget {
  final int index;
  const _SkeletonRow(this.index);

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      height: 72,
      decoration: BoxDecoration(
        color: cs.surfaceContainerHighest.withOpacity(0.4),
        borderRadius: BorderRadius.circular(16),
      ),
    );
  }
}
