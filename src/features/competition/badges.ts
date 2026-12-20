import {
  BookCheck,
  CalendarCheck,
  Crown,
  Flag,
  Medal,
  Mountain,
  RefreshCw,
  Sparkles,
  Star,
  Trophy,
  type LucideIcon,
} from 'lucide-react'

export const BADGES: Record<string, { name: string; how: string; icon: LucideIcon }> = {
  'first-solve': { name: 'First solve', how: 'Solve your first problem', icon: Sparkles },
  'ten-solved': { name: 'Ten down', how: 'Solve 10 problems', icon: Star },
  'fifty-solved': { name: 'Halfway there', how: 'Solve 50 problems', icon: Flag },
  'all-solved': { name: 'All one hundred', how: 'Solve all 100 problems', icon: Trophy },
  'topic-complete': { name: 'Topic complete', how: 'Solve every problem in one topic', icon: BookCheck },
  'first-advanced': { name: 'Steep climb', how: 'Solve an advanced problem', icon: Mountain },
  'never-gave-up': { name: 'Never gave up', how: 'Solve a problem after five or more tries', icon: RefreshCw },
  'five-days': { name: 'Regular practice', how: 'Practise on 5 different days', icon: CalendarCheck },
  'first-challenge': { name: 'Challenge accepted', how: 'Finish a big challenge', icon: Medal },
  'all-challenges': { name: 'Grand finisher', how: 'Finish all 3 big challenges', icon: Crown },
}
