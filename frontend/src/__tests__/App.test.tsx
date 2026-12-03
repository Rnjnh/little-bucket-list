import '@testing-library/jest-dom/vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi } from 'vitest'
import { AuthProvider } from '../context/AuthContext'
import { ToastProvider } from '../context/ToastContext'
import { LandingPage } from '../pages/LandingPage'
import { LoginPage } from '../pages/auth/AuthPages'
import { ProgressRing } from '../components/ProgressRing'
import { ConfirmDialog } from '../components/ConfirmDialog'

describe('Little Bucket List Frontend', () => {
  it('renders LandingPage hero headline and navigation', () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <LandingPage />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    )
    expect(screen.getByText('Your dreams deserve a little space.')).toBeInTheDocument()
    expect(screen.getByText('Start Your Bucket List')).toBeInTheDocument()
    expect(screen.getByText('Explore Inspiration')).toBeInTheDocument()
  })

  it('renders LoginPage and allows filling demo credentials', () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    )
    const demoBtn = screen.getByText(/Fill Demo Account/i)
    fireEvent.click(demoBtn)
    const emailInput = screen.getByPlaceholderText('you@example.com') as HTMLInputElement
    expect(emailInput.value).toBe('dreamer@littlebucketlist.app')
  })

  it('renders ProgressRing with percentage and label', () => {
    render(<ProgressRing percentage={75} label="Complete" />)
    expect(screen.getByText('75%')).toBeInTheDocument()
    expect(screen.getByText('Complete')).toBeInTheDocument()
  })

  it('calls onConfirm and onCancel in ConfirmDialog', () => {
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    render(
      <ConfirmDialog
        open={true}
        title="Delete dream?"
        message="This cannot be undone."
        confirmLabel="Delete"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    )
    fireEvent.click(screen.getByText('Delete'))
    expect(onConfirm).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByText('Cancel'))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})
