import type { Patient } from '@clinicboard/contracts'
import { useState, type FormEvent } from 'react'
import { useLoad } from '../api.ts'
import { messages } from '../copy/messages.ts'

export default function StaffPatients() {
  const [q, setQ] = useState('')
  const { data } = useLoad<Patient[]>(q ? `/api/staff/patients?q=${encodeURIComponent(q)}` : null)

  function search(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setQ(String(new FormData(e.currentTarget).get('q')).trim())
  }

  return (
    <>
      <div className="toolbar">
        <h1>환자</h1>
        <form className="search" onSubmit={search}>
          <input name="q" placeholder={messages.staff.searchHint} autoFocus />
          <button className="btn" type="submit">찾기</button>
        </form>
      </div>
      {q && data && (
        <table className="grid">
          <thead><tr><th>환자번호</th><th>이름</th><th>생년월일</th><th>연락처</th></tr></thead>
          <tbody>
            {data.map((p) => (
              <tr key={p.id}><td className="num">{p.id}</td><td><b>{p.name}</b></td><td className="num">{p.birthDate}</td><td className="num">{p.phone}</td></tr>
            ))}
            {data.length === 0 && <tr><td colSpan={4} className="empty">{messages.staff.noPatients}</td></tr>}
          </tbody>
        </table>
      )}
    </>
  )
}
