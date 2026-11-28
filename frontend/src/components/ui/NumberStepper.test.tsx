import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { NumberStepper } from './NumberStepper'

type HarnessProps = {
  initial?: number
  onChange: (value: number) => void
}

function Harness({ initial = 0, onChange }: HarnessProps) {
  const [value, setValue] = useState(initial)
  return (
    <NumberStepper
      label="Capacidad"
      value={value}
      onChange={(next) => {
        setValue(next)
        onChange(next)
      }}
    />
  )
}

describe('NumberStepper', () => {
  it('elimina los ceros a la izquierda al escribir manualmente', () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    const input = screen.getByLabelText('Capacidad')

    fireEvent.change(input, { target: { value: '020000' } })

    expect(input).toHaveValue('20000')
    expect(onChange).toHaveBeenLastCalledWith(20000)
  })

  it('permite escribir un negativo para que la validación lo rechace', () => {
    const onChange = vi.fn()
    render(<Harness initial={20} onChange={onChange} />)
    const input = screen.getByLabelText('Capacidad')

    fireEvent.change(input, { target: { value: '-5' } })

    expect(input).toHaveValue('-5')
    expect(onChange).toHaveBeenLastCalledWith(-5)
  })

  it('los botones incrementan sin pasar del máximo', () => {
    const onChange = vi.fn()
    render(<Harness initial={999_999} onChange={onChange} />)

    const increase = screen.getByRole('button', {
      name: /aumentar capacidad/i,
    })
    fireEvent.click(increase)
    expect(onChange).toHaveBeenLastCalledWith(1_000_000)

    fireEvent.click(increase)
    expect(onChange).toHaveBeenLastCalledWith(1_000_000)
  })
})
