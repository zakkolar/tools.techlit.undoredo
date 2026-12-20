import { describe, expect, it } from 'vitest'
import { layOutWall, SHELF_HEIGHT, signRatioFrom, type WallMeasurements } from '../wallLayout'

const measurements: WallMeasurements = {
  screenWidth: 1280,
  screenHeight: 800,
  historyWidth: 230,
  columnCenterX: 168,
  columnWidth: 288,
  editorCenterX: 680,
  editorWidth: 690,
  timerDigits: null,
  customerSpace: 480,
  signRatio: signRatioFrom({ width: 128, height: 29, fontSize: 16 }),
  openingBubbleHeight: null,
}

describe('layOutWall', () => {
  it('stacks the display and shelf above the customer without overlapping', () => {
    const { sign, toolbarTop, display, shelf } = layOutWall(measurements)
    expect(sign.centerX).toBe(measurements.editorCenterX)
    expect(sign.centerY).toBeLessThan(toolbarTop)
    expect(display.top + display.height).toBeGreaterThan(toolbarTop) // ends level with the toolbar's bottom
    expect(shelf!.top).toBeGreaterThan(display.top + display.height)
    expect(shelf!.top + SHELF_HEIGHT * shelf!.scale).toBeLessThan(800 - measurements.customerSpace)
    expect(shelf!.left + shelf!.width / 2).toBeCloseTo(measurements.columnCenterX)
  })

  it('shows a bigger, centered sign on the opening screen, and leaves everything else in place', () => {
    const usual = layOutWall(measurements)
    const opening = layOutWall({ ...measurements, openingBubbleHeight: 500 })
    expect(opening.sign.centerX).toBe(640)
    expect(opening.sign.fontSize).toBeGreaterThan(usual.sign.fontSize)
    expect({ ...opening, sign: null }).toEqual({ ...usual, sign: null })
  })

  it('fits the timer between the sign and the history, centered together over the banner', () => {
    expect(layOutWall(measurements).timer).toBeNull()
    for (const [screenWidth, editorWidth, digits] of [[1280, 690, 3], [1024, 480, 4], [1920, 1030, 4]] as const) {
      const editorCenterX = screenWidth - measurements.historyWidth - 20 - editorWidth / 2
      const { sign, timer, toolbarTop } = layOutWall({ ...measurements, screenWidth, editorWidth, editorCenterX, timerDigits: digits })
      const signWidth = sign.fontSize * measurements.signRatio.width + 8
      const timerWidth = timer!.fontSize * (1.7 + digits * 1.45 + 0.73) + 8
      const [signLeft, signRight] = [sign.centerX - signWidth / 2, sign.centerX + signWidth / 2]
      const [timerLeft, timerRight] = [timer!.centerX - timerWidth / 2, timer!.centerX + timerWidth / 2]
      expect(timerLeft).toBeGreaterThan(signRight + 20)
      expect(timerRight).toBeLessThanOrEqual(editorCenterX + editorWidth / 2 + 0.01)
      expect((signLeft + timerRight) / 2).toBeCloseTo(editorCenterX)
      expect(timer!.top + timer!.height).toBeLessThan(toolbarTop)
    }
  })

  it('leaves the shelf out of a tiny window, and keeps the sign readable', () => {
    const tiny = layOutWall({ ...measurements, screenWidth: 500, screenHeight: 350, customerSpace: 300 })
    expect(tiny.shelf).toBeNull()
    expect(tiny.sign.fontSize).toBe(24)
  })
})
