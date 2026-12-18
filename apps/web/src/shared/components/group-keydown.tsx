import { Button } from "./ui/button"
import type { ButtonProps } from "./ui/button"

export interface GroupKeyDownItemProps extends ButtonProps {
  children: React.ReactNode
}

export function GroupKeyDownItem({ children, ...props }: GroupKeyDownItemProps) {
  return (
    <Button role="radio" type="button" {...props}>
      {children}
    </Button>
  )
}

export interface GroupKeyDownProps extends React.ComponentPropsWithoutRef<'div'> {
  children: React.ReactNode
}

export function GroupKeyDown({ children, ...props }: GroupKeyDownProps) {
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault()

        const radios = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]'))
        const currentIndex = radios.findIndex((radio) => radio === event.target)

        if (radios.length === 0 || currentIndex === -1) {
            return
        }
        
        const nextIndex = (currentIndex + 1) % radios.length
        radios[nextIndex].focus()
    }

    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault()

        const radios = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]'))
        const currentIndex = radios.findIndex((radio) => radio === event.target)

         if (radios.length === 0 || currentIndex === -1) {
            return
        }
        
        const nextIndex = (currentIndex - 1 + radios.length) % radios.length
        radios[nextIndex].focus()
    }
  }

  return (
    <div role="radiogroup" onKeyDown={handleKeyDown} {...props}>
      {children}
    </div>
  )
}
