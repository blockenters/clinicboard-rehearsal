import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError, post } from '../api.ts'
import { errorMessage, messages } from '../copy/messages.ts'
import { useClinic } from './PatientLayout.tsx'

export default function PatientVerify() {
  const clinic = useClinic()
  const navigate = useNavigate()
  const [error, setError] = useState('')

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    try {
      await post(`/api/clinics/${clinic.slug}/verify`, {
        name: form.get('name'), birth: form.get('birth'), phoneLast4: form.get('phoneLast4'),
      })
      navigate(`/c/${clinic.slug}/my`)
    } catch (err) {
      const e2 = err as ApiError
      setError(errorMessage(e2.code, e2.message))
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h1>예약 확인</h1>
      <p className="muted">{messages.patient.verifyLead}</p>
      {error && <p className="alert error" role="alert">{error}</p>}
      <label>이름<input name="name" autoComplete="name" required autoFocus /></label>
      <label>생년월일 6자리<input name="birth" inputMode="numeric" maxLength={6} placeholder="예: 900514" required /></label>
      <label>휴대전화 뒤 4자리<input name="phoneLast4" inputMode="numeric" maxLength={4} required /></label>
      <button className="btn" type="submit">확인</button>
      <p className="hint">{messages.patient.verifyHint}</p>
    </form>
  )
}
