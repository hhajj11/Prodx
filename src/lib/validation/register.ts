// FILE: src/lib/validation/register.ts
// Pure validation functions — instant, per-field, no side effects.
// Used both on blur and on submit so errors appear under the exact field.

export type FieldError = string | null

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i

export function validateFullName(v: string): FieldError {
  const t = v.trim()
  if (!t) return 'Full name is required.'
  if (t.length < 2) return 'Name is too short.'
  if (t.length > 80) return 'Name is too long.'
  if (!/\s/.test(t)) return 'Please enter your first and last name.'
  if (!/^[\p{L}\p{M}\s'.\-]+$/u.test(t)) return 'Name contains invalid characters.'
  return null
}

export function validateEmail(v: string): FieldError {
  const t = v.trim()
  if (!t) return 'Email is required.'
  if (t.length > 254) return 'Email is too long.'
  if (!EMAIL_RE.test(t)) return 'Please enter a valid email address.'
  return null
}

export function validatePassword(v: string): FieldError {
  if (!v) return 'Password is required.'
  if (v.length < 8) return 'Password must be at least 8 characters.'
  if (v.length > 128) return 'Password is too long.'
  if (!/[A-Za-z]/.test(v)) return 'Password must contain a letter.'
  if (!/\d/.test(v)) return 'Password must contain a number.'
  return null
}

export function validateConfirmPassword(pw: string, confirm: string): FieldError {
  if (!confirm) return 'Please confirm your password.'
  if (pw !== confirm) return 'Passwords do not match.'
  return null
}

export function validateCountry(v: string): FieldError {
  if (!v) return 'Please select your country.'
  return null
}

export function passwordStrength(pw: string): { score: 0 | 1 | 2 | 3 | 4; label: string } {
  if (!pw) return { score: 0, label: '' }
  let s = 0
  if (pw.length >= 8) s++
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++
  if (/\d/.test(pw)) s++
  if (/[^A-Za-z0-9]/.test(pw) && pw.length >= 10) s++
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'] as const
  return { score: s as 0 | 1 | 2 | 3 | 4, label: labels[s] }
}

// Maps Supabase auth errors → which field should display the error.
// Keeps the user on the correct step and points them at the right input.
export function mapAuthErrorToField(
  message: string
): { field: 'email' | 'password' | 'form'; message: string; goToStep?: 1 } {
  const m = message.toLowerCase()
  if (m.includes('already registered') || m.includes('already been registered') || m.includes('user already exists')) {
    return { field: 'email', message: 'An account with this email already exists.', goToStep: 1 }
  }
  if (m.includes('invalid email') || m.includes('email address')) {
    return { field: 'email', message: 'Please enter a valid email address.', goToStep: 1 }
  }
  if (m.includes('password')) {
    return { field: 'password', message, goToStep: 1 }
  }
  if (m.includes('rate limit') || m.includes('too many')) {
    return { field: 'form', message: 'Too many attempts. Please wait a minute and try again.' }
  }
  return { field: 'form', message: message || 'Something went wrong. Please try again.' }
}