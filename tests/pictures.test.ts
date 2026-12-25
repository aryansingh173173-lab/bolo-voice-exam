import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MEET, PICTURES, sceneOf, tallOf } from '../src/content/acharyas'

const files = Object.keys(import.meta.glob('../public/acharyas/*.webp')).map((f) => f.replace('../public', ''))

describe("the Acharyas' pictures", () => {
  it('every one is there, wide and upright; Mahacharya Ji has only his real photo', () => {
    expect(PICTURES).toEqual({ mahacharya: 1, meera: 5, tapan: 5, dev: 5, ananya: 5 })
    for (const { id } of MEET)
      for (let n = 1; n <= PICTURES[id]; n++)
        for (const file of [sceneOf(id, n), tallOf(id, n)]) expect(files).toContain(file)
  })

  let asked: { src: string; onload: () => void }[] = []
  let portrait = true
  beforeEach(() => {
    vi.resetModules()
    asked = []
    portrait = true
    vi.stubGlobal('matchMedia', () => ({ matches: portrait }))
    vi.stubGlobal('Image', class {
      src = ''
      onload = () => {}
      constructor() {
        asked.push(this)
      }
    })
  })

  it('change one after another, round to the first, and only once the next has arrived', async () => {
    const { loadNext, pictureOf, turnPicture } = await import('../src/lib/pictures')
    expect(pictureOf('dev')).toBe(1)
    expect(turnPicture('dev')).toBe(false) // not fetched yet: the one on screen stays
    loadNext('dev')
    expect(asked.map((x) => x.src)).toEqual([tallOf('dev', 2)])
    expect(turnPicture('dev')).toBe(false)
    const seen = []
    for (let i = 0; i < 5; i++) {
      loadNext('dev')
      asked.at(-1)!.onload()
      expect(turnPicture('dev')).toBe(true)
      seen.push(pictureOf('dev'))
    }
    expect(seen).toEqual([2, 3, 4, 5, 1])
    expect(pictureOf('meera')).toBe(1)
  })
  it('Mahacharya Ji stays as he is, and nothing more is fetched for him', async () => {
    const { loadNext, pictureOf, turnPicture } = await import('../src/lib/pictures')
    loadNext('mahacharya')
    expect(asked).toHaveLength(0)
    expect(turnPicture('mahacharya')).toBe(false)
    expect(pictureOf('mahacharya')).toBe(1)
  })
  it('a screen turned on its side waits for the wide picture', async () => {
    const { loadNext, turnPicture } = await import('../src/lib/pictures')
    loadNext('ananya')
    asked[0].onload()
    portrait = false
    expect(turnPicture('ananya')).toBe(false)
    loadNext('ananya')
    expect(asked[1].src).toBe(sceneOf('ananya', 2))
    asked[1].onload()
    expect(turnPicture('ananya')).toBe(true)
  })
})
