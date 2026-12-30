import {
  Compass,
  Gauge,
  GitFork,
  Layers,
  Repeat,
  Scale,
  Shield,
  TrendingUp,
} from 'lucide-react';
import { BotSlot } from '../types/trading';

export function BotSlotIcon({
  iconKey,
  className = 'w-4 h-4',
}: {
  iconKey: BotSlot['iconKey'];
  className?: string;
}) {
  switch (iconKey) {
    case 'trending':
      return <TrendingUp className={className} />;
    case 'scale':
      return <Scale className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'network':
      return <GitFork className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'gauge':
      return <Gauge className={className} />;
    case 'repeat':
      return <Repeat className={className} />;
    case 'compass':
      return <Compass className={className} />;
  }
}
