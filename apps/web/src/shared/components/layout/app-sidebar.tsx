import type { Category } from '@sevd/core'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '../ui/sidebar'
import { Inbox, LayoutGrid, Settings, Star, X } from 'lucide-react'
import IconCategory from '../icon-category'
import TagBadge from '../tag-badge'
import type { DashboardView } from '@/routes/-search-params'
import { Button } from '../ui/button'
import { cn } from 'cn'

export type SidebarActiveSection =
  | { type: 'all' }
  | { type: 'view'; view: DashboardView }
  | { type: 'category'; categoryId: string }
  | { type: 'category-manage' }
  | { type: 'settings' }
  | { type: 'none' }

export interface SidebarCounts {
  total: number
  inbox: number
  favorites: number
  categories: Record<string, number>
}

export interface SidebarTagItem {
  tag: string
  count: number
}

export interface AppSidebarProps {
  activeSection: SidebarActiveSection
  counts: SidebarCounts
  selectedTags: string[]
  categories: Category[]
  tags: SidebarTagItem[]
  onSelectAll: () => void
  onSelectView: (view: DashboardView) => void
  onSelectCategory: (categoryId: string) => void
  onManageCategories: () => void
  onSelectSettings: () => void
  onToggleTag: (tag: string) => void
}

export default function AppSidebar({
  activeSection,
  counts,
  tags,
  selectedTags,
  categories,
  onSelectAll,
  onSelectView,
  onSelectCategory,
  onManageCategories,
  onSelectSettings,
  onToggleTag,
}: AppSidebarProps) {
  const { isMobile, setOpenMobile } = useSidebar()

  const closeOnMobile = () => {
    if (isMobile) {
      setOpenMobile(false)
    }
  }

  const runAndClose = (callback: () => void) => {
    callback()
    closeOnMobile()
  }

  const isAllActive = activeSection.type === 'all'
  const isInboxActive =
    activeSection.type === 'view' && activeSection.view === 'inbox'
  const isFavoritesActive =
    activeSection.type === 'view' && activeSection.view === 'favorites'
  const isManageActive = activeSection.type === 'category-manage'
  const isSettingsActive = activeSection.type === 'settings'

  return (
    <Sidebar className="w-64 border-r bg-background">
      <SidebarHeader className="px-4 text-lg font-semibold">
        <span className="text-lg font-semibold">SEVD</span>
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden absolute top-2 right-2 min-h-11 min-w-11"
          onClick={() => setOpenMobile(false)}
          aria-label="Fechar menu lateral"
        >
          <span className="sr-only">Fechar menu lateral</span>
          <X aria-hidden="true" className="size-4" />
        </Button>
      </SidebarHeader>
      <SidebarContent className="flex-1 overflow-y-auto">
        <SidebarGroup title="Navegação">
          <SidebarGroupLabel className="text-sm">Navegação</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={isAllActive}
                  aria-current={isAllActive ? 'page' : undefined}
                  className="min-h-11"
                  onClick={() => runAndClose(onSelectAll)}
                >
                  <LayoutGrid aria-hidden="true" className="size-4" />
                  <span>Todos os Links</span>{' '}
                  <span className="ml-auto text-xs tabular-nums text-muted-foreground">
                    {counts.total}
                  </span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={isInboxActive}
                  aria-current={isInboxActive ? 'page' : undefined}
                  className="min-h-11"
                  onClick={() => runAndClose(() => onSelectView('inbox'))}
                >
                  <Inbox aria-hidden="true" className="size-4" />
                  <span>Inbox</span>{' '}
                  <span className="ml-auto text-xs tabular-nums text-muted-foreground">
                    {counts.inbox}
                  </span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={isFavoritesActive}
                  aria-current={isFavoritesActive ? 'page' : undefined}
                  className="min-h-11"
                  onClick={() => runAndClose(() => onSelectView('favorites'))}
                >
                  <Star
                    aria-hidden="true"
                    className="size-4 text-amber-500 dark:text-amber-400 fill-current"
                  />
                  <span>Favoritos</span>{' '}
                  <span className="ml-auto text-xs tabular-nums text-muted-foreground">
                    {counts.favorites}
                  </span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup title="Categorias">
          <SidebarGroupLabel className="text-sm">Categorias</SidebarGroupLabel>
          <SidebarGroupAction
            type="button"
            aria-current={isManageActive ? 'page' : undefined}
            className={cn(
              'w-fit h-fit top-0 text-xs text-muted-foreground hover:text-primary hover:bg-transparent cursor-pointer',
              isManageActive && 'font-semibold text-primary',
            )}
            onClick={() => runAndClose(onManageCategories)}
          >
            Gerenciar
          </SidebarGroupAction>
          <SidebarGroupContent>
            {categories.length === 0 ? (
              <div className="px-4 py-2 text-sm text-muted-foreground">
                Nenhuma categoria ainda.
              </div>
            ) : (
              <SidebarMenu>
                {categories.map((category) => {
                  const isActive =
                    activeSection.type === 'category' &&
                    activeSection.categoryId === category.id

                  return (
                    <SidebarMenuItem key={category.id}>
                      <SidebarMenuButton
                        isActive={isActive}
                        aria-current={isActive ? 'page' : undefined}
                        className="min-h-11"
                        onClick={() =>
                          runAndClose(() => onSelectCategory(category.id))
                        }
                      >
                        <IconCategory
                          type={category.icon}
                          color={category.color}
                          className="size-4"
                        />
                        <span className="truncate">{category.name}</span>{' '}
                        <span className="ml-auto text-xs tabular-nums text-muted-foreground">
                          {counts.categories[category.id] ?? 0}
                        </span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            )}
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup title="Tags">
          <SidebarGroupLabel className="text-sm mb-2">Tags</SidebarGroupLabel>
          <SidebarGroupContent>
            {tags.length === 0 ? (
              <div className="px-4 py-2 text-sm text-muted-foreground">
                Nenhuma tag ainda.
              </div>
            ) : (
              <SidebarMenu className="flex-row flex-wrap gap-2 px-2">
                {tags.map(({ tag, count }) => {
                  const isSelected = selectedTags.includes(tag)

                  return (
                    <SidebarMenuItem className="w-auto" key={tag}>
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          runAndClose(() => onToggleTag(tag))
                        }}
                        className="rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      >
                        <TagBadge
                          name={`${tag} (${count})`}
                          className={cn(
                            'min-h-8 cursor-pointer px-2.5',
                            isSelected && 'bg-primary text-primary-foreground',
                          )}
                        />
                      </button>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            )}
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="px-4 py-3 text-sm text-muted-foreground">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              isActive={isSettingsActive}
              aria-current={isSettingsActive ? 'page' : undefined}
              className="min-h-11"
              onClick={() => runAndClose(onSelectSettings)}
            >
              <Settings aria-hidden="true" className="size-4" />
              <span>Configurações</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
