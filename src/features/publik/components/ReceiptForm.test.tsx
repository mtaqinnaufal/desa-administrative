// @vitest-environment jsdom
import { useState } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, expect, it } from 'vitest'
import { ReceiptForm } from './ReceiptForm'

function TrackingHarness() {
  const [value, setValue] = useState('')
  const location = useLocation()
  return (
    <>
      <ReceiptForm compact value={value} setValue={setValue} />
      <output>
        {location.pathname} {location.state?.submittedCode}
      </output>
    </>
  )
}

afterEach(cleanup)

it('menolak resi pendek dan mempertahankan fokus pada isian', () => {
  render(
    <MemoryRouter>
      <TrackingHarness />
    </MemoryRouter>,
  )
  const input = screen.getByLabelText('Kode resi')
  fireEvent.change(input, { target: { value: 'ADU-1234' } })
  fireEvent.click(screen.getByRole('button', { name: 'Lacak' }))
  expect(document.activeElement).toBe(input)
  expect(screen.getByRole('alert').textContent).toContain('kode lengkap')
  expect(screen.getByRole('status').textContent?.trim()).toBe('/')
})

it('meneruskan satu resi yang sudah dinormalisasi ke halaman hasil', () => {
  render(
    <MemoryRouter>
      <TrackingHarness />
    </MemoryRouter>,
  )
  fireEvent.change(screen.getByLabelText('Kode resi'), { target: { value: '  lds-srt-2612-abc234  ' } })
  fireEvent.click(screen.getByRole('button', { name: 'Lacak' }))
  expect(screen.getByRole('status').textContent).toBe('/lacak/LDS-SRT-2612-ABC234 LDS-SRT-2612-ABC234')
})
