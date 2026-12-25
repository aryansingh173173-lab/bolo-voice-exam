import { PICTURES, sceneOf, tallOf, type AcharyaId } from '../content/acharyas'

/**
 * Which picture of an Acharya the talk screen shows (Aryan, 25 Dec 2026: "some could be
 * expression change, some could be location change"). Each stays for one slow zoom there and
 * back, then the next one takes its place (components/Acharya.tsx). It is kept here, not in
 * the screen, so an Acharya who comes back (the test changes them at every question) is
 * already somewhere new. A picture is only shown once it is here: on a slow line the one on
 * screen simply stays.
 */
const now = new Map<AcharyaId, number>()
const here = new Set<string>()

/** Their picture right now: 1 is the home one, everything else in `PICTURES`. */
export const pictureOf = (id: AcharyaId): number => now.get(id) ?? 1
const after = (id: AcharyaId) => (pictureOf(id) % PICTURES[id]) + 1

/** The file this screen would show: upright for a phone held upright, wide otherwise (as in the stage's <picture>). */
const fileOf = (id: AcharyaId, n: number) => (matchMedia('(orientation: portrait)').matches ? tallOf(id, n) : sceneOf(id, n))

function load(file: string) {
  if (here.has(file)) return
  const img = new Image()
  img.onload = () => void here.add(file)
  img.src = file
}
/** Fetch the picture they will be seen in, before they come on. */
export const loadPicture = (id: AcharyaId) => load(fileOf(id, pictureOf(id)))
/** Fetch the one after it. */
export const loadNext = (id: AcharyaId) => {
  if (PICTURES[id] > 1) load(fileOf(id, after(id)))
}

/** On to their next picture, if it has arrived; says whether it moved. */
export function turnPicture(id: AcharyaId): boolean {
  const n = after(id)
  if (PICTURES[id] < 2 || !here.has(fileOf(id, n))) return false
  now.set(id, n)
  return true
}
