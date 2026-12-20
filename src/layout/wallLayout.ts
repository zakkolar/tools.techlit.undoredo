/**
 * Works out where things go on the shop's wall, from the top down: the shop sign with the
 * "now serving" display and the timer beside it, the toolbar, and the shelf of supplies.
 * Only numbers in and numbers out (all in px); useWallLayout does the measuring.
 */

export const SIGN_TILT_DEGREES = 1.5
const SIGN_TILT = Math.sin((SIGN_TILT_DEGREES * Math.PI) / 180)
const SIGN_TOP_GAP = 20 // px kept above the sign, so its strings show
const SIGN_BUBBLE_GAP = 40 // smallest space (px) between the big opening sign and the speech bubble
const SIGN_SIDE_GAP = 24 // smallest space (px) on each side of the big opening sign
const SIGN_MAX_FONT = 144 // px
const SIGN_MIN_FONT = 24 // px
/** The border of the sign and of the display (px, both sides together). */
const BORDER = 8
/** After the opening screen: how much of the screen's height and the wall's width the sign may take up. */
const SIGN_HEIGHT_SHARE = 0.13
const SIGN_WIDTH_SHARE = 0.5

const TOOLBAR_GAP = 16 // px between the sign and the toolbar
const TOOLBAR_HEIGHT = 60 // px, when it fits on one line
/** The size of DigitalDisplay in em, without the border. */
const DISPLAY_EM_HEIGHT = 5.5
const DISPLAY_EM_PADDING = 1.7 // left and right together
const DIGIT_EM_WIDTH = 1.45 // the timer's smaller digits, with the gap after each one
const COLON_EM_WIDTH = 0.73
const TIMER_GAP = 28 // px between the sign and the timer

/** The shelf's height in drawing units (see WallShelf), from the tallest item to the bottom of the brackets. */
export const SHELF_HEIGHT = 108
const SHELF_WIDTH = 270 // units: the narrowest it can be without crowding the items
const SHELF_GAP_SHARE = 0.1 // the gaps above and below it, each compared to the space it's in
const SHELF_COLUMN_SHARE = 0.82 // the most of the customer column's width it takes up
const SHELF_MIN_SCALE = 0.3 // any smaller (in a tiny window) and it's left out

/** The sign's size for each px of its font size (its padding is in em), without the border. */
export interface SignRatio {
  width: number
  height: number
}

/** The sign's SignRatio, from its size at some font size. */
export function signRatioFrom(sign: { width: number; height: number; fontSize: number }): SignRatio {
  const width = (sign.width - BORDER) / sign.fontSize
  // Tilting it makes it take up a bit more height.
  return { width, height: (sign.height - BORDER) / sign.fontSize + width * SIGN_TILT }
}

export interface WallMeasurements {
  screenWidth: number
  screenHeight: number
  historyWidth: number
  columnCenterX: number
  columnWidth: number
  editorCenterX: number
  editorWidth: number
  /** How many digits the timer shows (3 for 3:00), or null without a timer. */
  timerDigits: number | null
  /** Space to leave for the customer and speech bubble, from the bottom of the screen. */
  customerSpace: number
  signRatio: SignRatio
  /** On the opening screen: from the bottom of the screen to the top of the speech bubble. Otherwise null. */
  openingBubbleHeight: number | null
}

export interface SignPosition {
  centerX: number
  centerY: number
  fontSize: number
}

export interface WallLayout {
  sign: SignPosition
  toolbarTop: number
  /** Goes from the top of the shop sign's left side down to the bottom of the toolbar. */
  display: { centerX: number; top: number; height: number; fontSize: number }
  /** To the right of the sign: the same height, and level with its top right corner. null if there isn't one. */
  timer: { centerX: number; top: number; height: number; fontSize: number } | null
  /** Fills the wall between the display and the speech bubble. null if there's no room. */
  shelf: { left: number; top: number; width: number; scale: number } | null
}

export function layOutWall(m: WallMeasurements): WallLayout {
  const { signRatio } = m
  const fontForWidth = (width: number) => (width - BORDER) / signRatio.width
  const fontForHeight = (height: number) => (height - BORDER) / signRatio.height
  const heightForFont = (font: number) => font * signRatio.height + BORDER

  // The usual sign size, which everything below the sign is placed from (even on the opening screen).
  const wallWidth = m.screenWidth - m.historyWidth
  const timerEmWidth = m.timerDigits === null ? 0 : DISPLAY_EM_PADDING + m.timerDigits * DIGIT_EM_WIDTH + COLON_EM_WIDTH
  // The timer is as tall as the sign itself (without the extra height from the tilt).
  // This is its width for each px of the SIGN's font size.
  const timerRatio = ((signRatio.height - signRatio.width * SIGN_TILT) / DISPLAY_EM_HEIGHT) * timerEmWidth
  const usualFont = Math.max(
    SIGN_MIN_FONT,
    Math.min(
      fontForHeight(m.screenHeight * SIGN_HEIGHT_SHARE),
      fontForWidth(wallWidth * SIGN_WIDTH_SHARE),
      // With a timer: small enough for both to fit over the banner.
      m.timerDigits === null ? Infinity : (m.editorWidth - TIMER_GAP - 2 * BORDER) / (signRatio.width + timerRatio),
    ),
  )
  const usualHeight = heightForFont(usualFont)
  const toolbarTop = Math.round(SIGN_TOP_GAP + usualHeight + TOOLBAR_GAP)

  // The sign tilts around its center, so its left side is this much lower than its middle.
  const leftSideDrop = ((usualFont * signRatio.width + BORDER) / 2) * SIGN_TILT
  const untiltedHeight = usualHeight - usualFont * signRatio.width * SIGN_TILT
  const displayTop = SIGN_TOP_GAP + (usualHeight - untiltedHeight) / 2 + leftSideDrop
  const displayHeight = toolbarTop + TOOLBAR_HEIGHT - displayTop

  // With a timer, the sign and the timer are centered over the banner together.
  const timerWidth = usualFont * timerRatio + BORDER
  const signShift = m.timerDigits === null ? 0 : (TIMER_GAP + timerWidth) / 2
  const signCenterX = m.editorCenterX - signShift
  const signRight = signCenterX + (usualFont * signRatio.width + BORDER) / 2

  return {
    sign:
      m.openingBubbleHeight === null
        ? { centerX: signCenterX, centerY: SIGN_TOP_GAP + usualHeight / 2, fontSize: usualFont }
        : openingSign(m.openingBubbleHeight),
    toolbarTop,
    display: {
      centerX: m.columnCenterX,
      top: displayTop,
      height: displayHeight,
      fontSize: (displayHeight - BORDER) / DISPLAY_EM_HEIGHT,
    },
    timer:
      m.timerDigits === null
        ? null
        : {
            centerX: signRight + TIMER_GAP + timerWidth / 2,
            // The tilt makes the sign's top right corner its highest point.
            top: SIGN_TOP_GAP,
            height: untiltedHeight,
            fontSize: (untiltedHeight - BORDER) / DISPLAY_EM_HEIGHT,
          },
    shelf: placeShelf(displayTop + displayHeight),
  }

  /** The big sign on the opening screen, above the customer in the middle. */
  function openingSign(bubbleHeight: number): SignPosition {
    const bubbleTop = m.screenHeight - bubbleHeight
    const fontSize = Math.max(
      SIGN_MIN_FONT,
      Math.min(
        fontForWidth(m.screenWidth - 2 * SIGN_SIDE_GAP),
        fontForHeight(bubbleTop - SIGN_BUBBLE_GAP - SIGN_TOP_GAP),
        SIGN_MAX_FONT,
      ),
    )
    const height = heightForFont(fontSize)
    // With room to spare, hang halfway between as close as allowed and centered in the space above the bubble.
    const gap = Math.max(SIGN_BUBBLE_GAP, (SIGN_BUBBLE_GAP + (bubbleTop - height) / 2) / 2)
    return { centerX: m.screenWidth / 2, centerY: bubbleTop - gap - height / 2, fontSize }
  }

  /** Centered in the space under the display. The gap below looks bigger when the bubble or the customer's hair is short. */
  function placeShelf(displayBottom: number): WallLayout['shelf'] {
    const space = m.screenHeight - m.customerSpace - displayBottom
    const scale = Math.min(
      (m.columnWidth * SHELF_COLUMN_SHARE) / SHELF_WIDTH,
      (space * (1 - 2 * SHELF_GAP_SHARE)) / SHELF_HEIGHT,
    )
    if (scale <= SHELF_MIN_SCALE) return null
    const width = SHELF_WIDTH * scale
    return {
      left: m.columnCenterX - width / 2,
      top: displayBottom + (space - SHELF_HEIGHT * scale) / 2,
      width,
      scale,
    }
  }
}
