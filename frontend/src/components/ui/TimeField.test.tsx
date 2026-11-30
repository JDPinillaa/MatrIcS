import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { TimeField } from './TimeField'

type HarnessProps = {
  initial?: string
  onChange: (value: string) => void
}

function Harness({ initial = '06:00', onChange }: HarnessProps) {
  const [value, setValue] = useState(initial)
  return (
    <TimeField
      label="Hora"
      value={value}
      onChange={(next) => {
        setValue(next)
        onChange(next)
      }}
    />
  )
}

describe('TimeField', () => {
  it('muestra la hora en formato 24 h', () => {
    render(<Harness onChange={vi.fn()} />)

    expect(screen.getByLabelText('Hora')).toHaveValue('06:00')
  })

  it('enmascara los dígitos como HH:MM mientras se escribe', () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    const input = screen.getByLabelText('Hora')

    fireEvent.change(input, { target: { value: '1830' } })

    expect(input).toHaveValue('18:30')
    expect(onChange).toHaveBeenLastCalledWith('18:30')
  })

  it('normaliza valores parciales al salir del campo', () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    const input = screen.getByLabelText('Hora')

    fireEvent.change(input, { target: { value: '630' } })
    fireEvent.blur(input)

    expect(input).toHaveValue('06:30')
    expect(onChange).toHaveBeenLastCalledWith('06:30')
  })

  it('revierte al último valor válido si el texto no forma una hora', () => {
    const onChange = vi.fn()
    render(<Harness initial="18:00" onChange={onChange} />)
    const input = screen.getByLabelText('Hora')

    fireEvent.change(input, { target: { value: '9999' } })
    fireEvent.blur(input)

    expect(input).toHaveValue('18:00')
    expect(onChange).not.toHaveBeenCalled()
  })
})
