import logoImg from '@/assets/icon.svg'
import { cn } from '@/lib/utils'

export default function Logo({ className }: { className?: string }) {
  return (
    <div className={cn('flex gap-2 items-center', className)}>
      <img src={logoImg} className="size-8" />
      <span className="text-lg font-semibold">SEVD</span>
    </div>
  )
}
