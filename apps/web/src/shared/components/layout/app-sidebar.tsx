import type { CategoryIcon, ColorToken } from '@sevd/core'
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
import { Inbox, LayoutGrid, Star, X } from 'lucide-react'
import IconCategory from '../icon-category'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import TagBadge from '../tag-badge'
import type { DashboardView } from '@/routes/-search-params'
import { Button } from '../ui/button'
import { cn } from 'cn'

const categories = [
  {
    title: 'QA',
    icon: 'Folder',
    color: 'blue',
    count: 12,
  },
  {
    title: 'Development',
    icon: 'Code',
    color: 'emerald',
    count: 24,
  },
  {
    title: 'Design',
    icon: 'Palette',
    color: 'indigo',
    count: 8,
  },
] satisfies {
  title: string
  icon: CategoryIcon
  color: ColorToken
  count: number
}[]

const tags: string[] = [
  'react',
  'nextjs',
  'typescript',
  'tailwindcss',
  'nodejs',
]

export default function AppSidebar() {
  const navigate = useNavigate()
  const { tags: activeTags } = useSearch({ from: '/_dashboard/' })
  const selectedTags = activeTags?.split(',') ?? []
  const { toggleSidebar } = useSidebar()

  const handleAll = () => {
    navigate({
      to: '/',
      search: (prev) => ({ ...prev, view: undefined, cat: undefined }),
    })
  }

  const handleView = (view: DashboardView) => {
    navigate({
      to: '/',
      search: (prev) => ({ ...prev, view, cat: undefined }),
    })
  }

  const handleCategory = (cat: string) => {
    navigate({
      to: '/',
      search: (prev) => ({ ...prev, cat, view: undefined }),
    })
  }

  return (
    <Sidebar className="w-64 border-r bg-background">
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden absolute top-2 right-2"
        onClick={toggleSidebar}
        aria-label="Fechar menu lateral"
      >
        <span className="sr-only">Fechar menu lateral</span>
        <X className="size-4" />
      </Button>
      <SidebarHeader className="px-4 text-lg font-semibold">SEVD</SidebarHeader>
      <SidebarContent className="flex-1 overflow-y-auto">
        <SidebarGroup title="Navegação">
          <SidebarGroupLabel className="text-sm">Navegação</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={() => handleAll()}>
                  <LayoutGrid className="size-4" />
                  <span>Todos os Links</span>
                </SidebarMenuButton>
                <SidebarMenuButton onClick={() => handleView('inbox')}>
                  <Inbox className="size-4" />
                  <span>Inbox</span>
                </SidebarMenuButton>
                <SidebarMenuButton onClick={() => handleView('favorites')}>
                  <Star className="size-4 text-yellow-400 fill-current" />
                  <span>Favoritos</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup title="Categorias">
          <SidebarGroupLabel className="text-sm">Categorias</SidebarGroupLabel>
          <SidebarGroupAction
            className="mr-6 text-xs text-muted-foreground hover:text-primary hover:bg-transparent cursor-pointer"
            onClick={() => navigate({ to: '/categories' })}
          >
            Gerenciar
          </SidebarGroupAction>
          <SidebarGroupContent>
            <SidebarMenu>
              {categories.map((category) => (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    key={category.title}
                    onClick={() => handleCategory(category.title)}
                  >
                    <IconCategory
                      type={category.icon}
                      color={category.color}
                      className="size-4"
                    />
                    <span>{category.title}</span>
                    <span className="ml-auto text-sm text-muted-foreground">
                      {category.count}
                    </span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup title="Tags">
          <SidebarGroupLabel className="text-sm mb-2">Tags</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="flex-row flex-wrap gap-2">
              {tags.map((tag) => {
                const isSelected = selectedTags.includes(tag)

                return (
                  <SidebarMenuItem className="flex flex-wrap gap-2">
                    <Link
                      to={'/'}
                      search={(prev) => {
                        const nextTags = prev.tags ? `${prev.tags},${tag}` : tag
                        return {
                          ...prev,
                          tags: nextTags,
                        }
                      }}
                      key={tag}
                    >
                      <TagBadge
                        name={tag}
                        className={cn(
                          'cursor-pointer',
                          isSelected && 'bg-primary text-primary-foreground',
                        )}
                      />
                    </Link>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="px-4 py-3 text-sm text-muted-foreground">
        <Link to="/settings" className="hover:text-primary hover:underline">
          Configurações
        </Link>
      </SidebarFooter>
    </Sidebar>
  )
}
