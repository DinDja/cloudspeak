import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

const VIEWPORT_MARGIN = 8

/**
 * Reusable right-click (context) menu.
 *
 * Menus are described as an array of items:
 *   { id, label, icon, disabled, danger, onSelect } — a clickable action
 *   { id, type: 'separator' }                       — a horizontal rule
 *
 * `useContextMenu()` provides { menu, open, close } for a view:
 *   menu.open(event, items)   — inside onContextMenu handlers
 *   close                     — passed straight to this component.
 */
export function useContextMenu() {
  const [menu, setMenu] = useState(null)
  const open = useCallback((event, items) => {
    if (event) {
      event.preventDefault()
      event.stopPropagation()
    }
    setMenu({
      x: event?.clientX ?? VIEWPORT_MARGIN,
      y: event?.clientY ?? VIEWPORT_MARGIN,
      items: Array.isArray(items) ? items.filter(Boolean) : [],
    })
  }, [])
  const close = useCallback(() => setMenu(null), [])
  return { menu, open, close }
}

export default function ContextMenu({ menu, onClose }) {
  const containerRef = useRef(null)
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })
  const [position, setPosition] = useState(null)

  // Internal handler for items in menus that are rendered from a state object.
  useLayoutEffect(() => {
    if (!menu) {
      setPosition(null)
      return
    }
    const element = containerRef.current
    if (!element) {
      setPosition(null)
      return
    }
    const rect = element.getBoundingClientRect()
    const flipRight = rect.width + menu.x + VIEWPORT_MARGIN > window.innerWidth && menu.x >= rect.width
    const flipBottom = rect.height + menu.y + VIEWPORT_MARGIN > window.innerHeight && menu.y >= rect.height
    setPosition({
      left: Math.max(VIEWPORT_MARGIN, flipRight ? menu.x - rect.width : menu.x),
      top: Math.max(VIEWPORT_MARGIN, flipBottom ? menu.y - rect.height : menu.y),
    })
  }, [menu])

  useLayoutEffect(() => {
    if (!menu) return
    const first = containerRef.current?.querySelector('button.context-menu__item:not(:disabled)')
    first?.focus()
  }, [menu])

  // Close on anything that should dismiss a context menu: click outside, a new
  // right-click elsewhere, Escape, scroll, resize and window blur.
  useLayoutEffect(() => {
    if (!menu) return undefined
    const isInside = (target) =>
      containerRef.current instanceof Node &&
      target instanceof Node &&
      containerRef.current.contains(target)
    const close = () => onCloseRef.current?.()
    const handlePointerDown = (event) => {
      if (!isInside(event.target)) close()
    }
    // Runs in the capture phase, so it always dismisses the current menu
    // before any element handler opens a new one.
    const handleContextMenu = (event) => {
      if (!isInside(event.target)) close()
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        close()
      }
    }
    const handleScroll = (event) => {
      if (!isInside(event.target)) close()
    }
    window.addEventListener('pointerdown', handlePointerDown, true)
    window.addEventListener('contextmenu', handleContextMenu, true)
    window.addEventListener('keydown', handleKeyDown, true)
    window.addEventListener('scroll', handleScroll, true)
    window.addEventListener('resize', close)
    window.addEventListener('blur', close)
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown, true)
      window.removeEventListener('contextmenu', handleContextMenu, true)
      window.removeEventListener('keydown', handleKeyDown, true)
      window.removeEventListener('scroll', handleScroll, true)
      window.removeEventListener('resize', close)
      window.removeEventListener('blur', close)
    }
  }, [Boolean(menu)])

  const handleKeyDown = (event) => {
    const items = Array.from(
      containerRef.current?.querySelectorAll('button.context-menu__item:not(:disabled)') ?? [],
    )
    if (!items.length) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      const currentIndex = items.indexOf(document.activeElement)
      const nextIndex = event.key === 'ArrowDown'
        ? currentIndex < 0 ? 0 : (currentIndex + 1) % items.length
        : event.key === 'ArrowUp'
        ? currentIndex < 0 ? items.length - 1 : (currentIndex - 1 + items.length) % items.length
        : event.key === 'Home' ? 0 : items.length - 1
      items[nextIndex]?.focus()
    } else if (event.key === 'Tab') {
      onCloseRef.current?.()
    }
  }

  if (!menu) return null

  const activate = (item) => {
    if (item.disabled) return
    onClose?.()
    item.onSelect?.()
  }

  return (
    <div
      ref={containerRef}
      role="menu"
      aria-label="Menu de ações"
      className="context-menu"
      style={position ?? { left: menu.x, top: menu.y }}
      onKeyDown={handleKeyDown}
      onContextMenu={(event) => event.preventDefault()}
    >
      {menu.items.map((item, index) => {
        const key = item.id ?? `item-${index}`
        if (item.type === 'separator') {
          return <div key={key} role="separator" className="context-menu__separator" />
        }
        const Icon = item.icon
        return (
          <button
            key={key}
            type="button"
            role="menuitem"
            tabIndex={-1}
            className={`context-menu__item${item.danger ? ' context-menu__item--danger' : ''}${item.selected ? ' context-menu__item--selected' : ''}`}
            disabled={item.disabled}
            aria-disabled={item.disabled || undefined}
            onClick={() => activate(item)}
          >
            {Icon && <Icon size={14} aria-hidden="true" />}
            <span>{item.label}</span>
          </button>
        )
      })}
    </div>
  )
}
