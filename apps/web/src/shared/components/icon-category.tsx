import type { CategoryIcon, ColorToken } from '@sevd/core'
import { cn } from '@/lib/utils'
import {
  ArchiveIcon,
  BookmarkIcon,
  BookOpenIcon,
  BriefcaseIcon,
  CodeIcon,
  CompassIcon,
  CpuIcon,
  DatabaseIcon,
  FileTextIcon,
  FolderIcon,
  GlobeIcon,
  GraduationCapIcon,
  HeartIcon,
  LayersIcon,
  MusicIcon,
  PaletteIcon,
  ServerIcon,
  ShieldIcon,
  ShoppingBagIcon,
  SparklesIcon,
  TerminalIcon,
  VideoIcon,
  WrenchIcon,
  ZapIcon,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

const iconMap: Record<CategoryIcon, LucideIcon> = {
  Terminal: TerminalIcon,
  Folder: FolderIcon,
  Code: CodeIcon,
  Server: ServerIcon,
  Database: DatabaseIcon,
  BookOpen: BookOpenIcon,
  FileText: FileTextIcon,
  Globe: GlobeIcon,
  Cpu: CpuIcon,
  Layers: LayersIcon,
  Briefcase: BriefcaseIcon,
  GraduationCap: GraduationCapIcon,
  Wrench: WrenchIcon,
  Palette: PaletteIcon,
  Sparkles: SparklesIcon,
  Video: VideoIcon,
  Music: MusicIcon,
  ShoppingBag: ShoppingBagIcon,
  Shield: ShieldIcon,
  Zap: ZapIcon,
  Compass: CompassIcon,
  Bookmark: BookmarkIcon,
  Archive: ArchiveIcon,
  Heart: HeartIcon,
}

const colorMap: Record<ColorToken, string> = {
  blue: 'text-token-blue-fg',
  indigo: 'text-token-indigo-fg',
  emerald: 'text-token-emerald-fg',
  rose: 'text-token-rose-fg',
  amber: 'text-token-amber-fg',
  cyan: 'text-token-cyan-fg',
  violet: 'text-token-violet-fg',
  zinc: 'text-token-zinc-fg',
}

interface IconCategoryProps {
  type: CategoryIcon
  color: ColorToken
  className?: string
}

export default function IconCategory({
  type,
  className,
  color,
}: IconCategoryProps) {
  const IconComponent = iconMap[type] || FolderIcon
  return (
    <IconComponent
      className={cn('size-4', colorMap[color], className)}
      aria-hidden="true"
    />
  )
}
