// Typed fixtures for the /fx playground, built from src/mock. Never import this from app code (it is not lazy).
import generated from '../mock/generated.json'
import { getChatPreview, toConcert, toMatch, toPersona } from '../lib/data'
import type { ChatLine, Concert, Match, MockData, Persona, TasteDim } from '../lib/types'

const mock = generated as unknown as MockData

export const persona: Persona = toPersona(mock.personas.find((p) => p.handle === 'juno')!)
export const personas: Persona[] = mock.personas.filter((p) => p.starter).map(toPersona)
export const dims: TasteDim[] = persona.dims
export const concerts: Concert[] = mock.concerts.juno.map(toConcert)
export const concert: Concert = concerts.find((c) => c.slug === 'tame-impala')!

const all: Match[] = mock.matches.juno['tame-impala'].map(toMatch)

/** 5 twins + 1 opposite (juno at Tame Impala). */
export const matchesFull: Match[] = all
/** 3 twins, no opposite. */
export const matchesThree: Match[] = all.filter((m) => m.kind === 'twin').slice(0, 3)
/** No matches. */
export const matchesEmpty: Match[] = []

export const chat: ChatLine[] = getChatPreview(all[0], concert)
