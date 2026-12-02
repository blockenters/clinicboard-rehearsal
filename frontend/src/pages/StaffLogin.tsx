import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError, post } from '../api.ts'
import { errorMessage, messages } from '../copy/messages.ts'

export default function StaffLogin() {
  const navigate = useNavigate()
  const [error, setError] = useState('')

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    try {
      await post('/api/staff/login', { email: form.get('email'), password: form.get('password') })
      navigate('/staff')
    } catch (err) {
      const e2 = err as ApiError
      setError(errorMessage(e2.code, e2.message))
    }
  }

  return (
    <form className="login" onSubmit={submit}>
      <span className="brand">클리닉보드</span>
      <h1>의원 직원 로그인</h1>
      {error && <p className="alert error" role="alert">{error}</p>}
      <label>이메일<input name="email" type="email" autoComplete="username" required autoFocus /></label>
      <label>비밀번호<input name="password" type="password" autoComplete="current-password" required /></label>
      <button className="btn" type="submit">로그인</button>
      <p className="hint">{messages.staff.loginHint}</p>
    </form>
  )
}
