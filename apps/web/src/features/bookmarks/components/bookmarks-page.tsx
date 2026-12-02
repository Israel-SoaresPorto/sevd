import { Button } from '@/shared/components/ui/button'
import { Filter, LayoutGrid, Menu, Plus, Search } from 'lucide-react'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/shared/components/ui/input-group'
import {
  NativeSelect,
  NativeSelectOption,
} from '@/shared/components/ui/native-select'
import AppHeader from '@/shared/components/layout/app-header'

export default function BookmarksPage() {
  return (
    <div className="flex flex-col w-full">
      <AppHeader className="flex items-center justify-between gap-4">
        <InputGroup className="bg-muted w-full max-w-md">
          <InputGroupInput
            type="text"
            placeholder="Buscar por título, dominio, ou nota"
            className=""
          />
          <InputGroupAddon>
            <Search className="size-4 text-muted-foreground" />
          </InputGroupAddon>
        </InputGroup>
        <div>
          <Button>
            <Plus className="size-4" />
            <span className="hidden sm:block">Novo Link</span>
          </Button>
        </div>
      </AppHeader>
      <main className="flex-1 overflow-y-auto px-4 @container">
        <section className="flex flex-col @xl:flex-row items-start @xl:items-center gap-4 @xl:justify-between py-2">
          <div className="flex items-center gap-2">
            <Filter className="size-4 text-muted-foreground" />
            <span className="text-sm">Filtros ativos</span>
          </div>
          <div className="w-full @xl:w-auto flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 bg-muted p-1 rounded-md">
              <Button variant="outline" size="icon-sm">
                <LayoutGrid className="size-4" />
              </Button>
              <Button variant="ghost" size="icon-sm">
                <Menu className="size-4" />
              </Button>
            </div>
            <NativeSelect className="bg-muted text-sm">
              <NativeSelectOption value="recent">Recentes</NativeSelectOption>
              <NativeSelectOption value="oldest">
                Mais antigos
              </NativeSelectOption>
              <NativeSelectOption value="alpha">
                Ordem alfabética (A-Z)
              </NativeSelectOption>
            </NativeSelect>
          </div>
        </section>
        <div className="flex flex-col gap-4">
          <h1 className="text-2xl font-semibold">Bookmarks</h1>
          <p className="text-sm text-muted-foreground">
            Here you can find all your saved bookmarks.
          </p>
        </div>
      </main>
    </div>
  )
}
