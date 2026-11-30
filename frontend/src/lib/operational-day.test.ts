import { describe, expect, it } from 'vitest'
import { currentOperationalDay } from './operational-day'

describe('currentOperationalDay (S-02: 06:00 a 05:59 America/Bogota)', () => {
  it('las 18:35 de Bogotá pertenecen al día operativo de ese mismo día', () => {
    expect(currentOperationalDay(new Date('2026-11-28T23:35:00.000Z'))).toBe(
      '2026-11-28',
    )
  })

  it('las 05:00 de Bogotá siguen perteneciendo al día operativo anterior', () => {
    expect(currentOperationalDay(new Date('2026-11-29T10:00:00.000Z'))).toBe(
      '2026-11-28',
    )
  })

  it('las 06:00 de Bogotá inician el nuevo día operativo', () => {
    expect(currentOperationalDay(new Date('2026-11-29T11:00:00.000Z'))).toBe(
      '2026-11-29',
    )
  })
})
