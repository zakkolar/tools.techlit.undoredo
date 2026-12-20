import { nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch, type Ref } from 'vue'
import type { CustomerSize } from '@/components/CustomerPanel.vue'
import { layOutWall, signRatioFrom, type SignRatio, type WallLayout } from '@/layout/wallLayout'

/** How long the customer column takes to slide to or from the middle. */
export const CUSTOMER_SLIDE_MS = 650

type ComponentRef = Ref<{ $el: HTMLElement } | null>

interface WallElements {
  layout: Ref<HTMLElement | null>
  editor: Ref<HTMLElement | null>
  customer: ComponentRef
  history: ComponentRef
  sign: ComponentRef
}

/**
 * Measures the screen and keeps the things on the wall in place (see layOutWall),
 * and drops the shop sign in when the page loads.
 */
export function useWallLayout(elements: WallElements, isOpening: Ref<boolean>, timerDigits: number | null) {
  /** null until everything has been measured. */
  const wall = shallowRef<WallLayout | null>(null)
  /** On the opening screen: how far the customer column must move to sit in the middle of the layout (layout pixels, ignoring transforms). */
  const centerOffset = ref(0)
  const signDropped = ref(false)
  /** Until the drop is over. After that, the sign glides between its places instead. */
  const signDropping = ref(true)
  /** How long the big sign's drop takes. */
  const signDropMs = ref(CUSTOMER_SLIDE_MS)

  let customerSize: CustomerSize | null = null
  let signRatio: SignRatio | null = null
  /** When the first customer's slide to the middle started (performance.now()). */
  let slideStartedAt = 0
  let dropPending = false
  let dropTimer: ReturnType<typeof setTimeout> | undefined

  function measureCenterOffset() {
    const layout = elements.layout.value
    const column = elements.customer.value?.$el
    if (!layout || !column) return
    centerOffset.value = layout.clientWidth / 2 - (column.offsetLeft + column.offsetWidth / 2)
  }

  function measureSignRatio() {
    const sign = elements.sign.value?.$el
    if (!sign) return
    const fontSize = parseFloat(getComputedStyle(sign).fontSize)
    signRatio = signRatioFrom({ width: sign.offsetWidth, height: sign.offsetHeight, fontSize })
  }

  function arrangeWall() {
    const layout = elements.layout.value
    const editor = elements.editor.value
    const column = elements.customer.value?.$el
    const history = elements.history.value?.$el
    if (!layout || !editor || !column || !history || !customerSize || !signRatio) return
    const greetingScale = Number(getComputedStyle(column).getPropertyValue('--greeting-scale')) || 1
    wall.value = layOutWall({
      screenWidth: layout.clientWidth,
      screenHeight: layout.clientHeight,
      historyWidth: history.offsetWidth,
      columnCenterX: column.offsetLeft + column.offsetWidth / 2,
      columnWidth: column.offsetWidth,
      editorCenterX: editor.offsetLeft + editor.offsetWidth / 2,
      editorWidth: editor.offsetWidth,
      timerDigits,
      customerSpace: customerSize.editingHeight,
      signRatio,
      openingBubbleHeight: isOpening.value ? customerSize.height * greetingScale : null,
    })
  }

  async function onCustomerResize(size: CustomerSize) {
    customerSize = size
    if (signDropped.value) return arrangeWall()
    // Page load: the first customer has been measured, so drop the sign in above them.
    if (dropPending) return
    dropPending = true
    // Wait briefly for the sign's font, so its size doesn't jump on the way in.
    await Promise.race([document.fonts.load('900 1em Teachers'), new Promise((done) => setTimeout(done, 300))])
    measureSignRatio()
    // Put it straight above its spot first, without animating, so it only moves straight down.
    arrangeWall()
    await nextTick()
    void elements.sign.value?.$el.offsetHeight // makes the browser apply that before the drop starts
    // Use whatever is left of the customer's slide, so they stop at the same moment.
    signDropMs.value = Math.max(300, CUSTOMER_SLIDE_MS - (performance.now() - slideStartedAt))
    signDropped.value = true
    dropTimer = setTimeout(() => (signDropping.value = false), signDropMs.value)
  }

  function measureLayout() {
    measureCenterOffset()
    arrangeWall()
  }

  watch(isOpening, () => {
    signDropping.value = false
    arrangeWall()
  })

  let resizeObserver: ResizeObserver | undefined
  onMounted(() => {
    slideStartedAt = performance.now()
    measureLayout()
    resizeObserver = new ResizeObserver(measureLayout)
    if (elements.layout.value) resizeObserver.observe(elements.layout.value)
  })
  onBeforeUnmount(() => {
    resizeObserver?.disconnect()
    clearTimeout(dropTimer)
  })

  return { wall, centerOffset, signDropped, signDropping, signDropMs, onCustomerResize }
}
