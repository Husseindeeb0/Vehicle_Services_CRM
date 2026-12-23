import { useLayoutEffect } from 'react'

// A confirm window can open over a form window: the page scrolls again only when the last one closes.
let lockCount = 0

/** Stops the page behind an open window or menu from scrolling. */
export function useLockPageScroll(isLocked: boolean) {
  useLayoutEffect(() => {
    if (!isLocked) {
      return
    }
    lockCount += 1
    if (lockCount === 1) {
      const page = document.documentElement
      // Takes the place of the scrollbar that disappears, so the page does not move sideways.
      document.body.style.paddingRight = `${window.innerWidth - page.clientWidth}px`
      page.style.overflow = 'hidden'
    }

    return () => {
      lockCount -= 1
      if (lockCount === 0) {
        document.body.style.paddingRight = ''
        document.documentElement.style.overflow = ''
      }
    }
  }, [isLocked])
}
