import type { Appointment } from '@clinicboard/contracts'
import { useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { post, useLoad } from '../api.ts'
import { messages } from '../copy/messages.ts'
import { kdate, STATUS_CLASS } from '../format.ts'
import { useClinic } from './PatientLayout.tsx'

interface Me { patient: { id: string; name: string }; today: string }

export default function PatientMy() {
  const clinic = useClinic()
  const navigate = useNavigate()
  const notice = (useLocation().state as { notice?: string } | null)?.notice
  const { data: me, error } = useLoad<Me>('/api/patient/me')
  const { data: list } = useLoad<Appointment[]>(me ? '/api/patient/appointments' : null)

  useEffect(() => {
    if (error?.status === 401) navigate(`/c/${clinic.slug}`, { replace: true })
  }, [error, navigate, clinic.slug])

  async function leave() {
    await post('/api/patient/logout')
    navigate(`/c/${clinic.slug}`)
  }

  if (!me || !list) return null
  const upcoming = list.filter((a) => a.status === '예약됨' && a.date >= me.today).reverse()
  const past = list.filter((a) => !upcoming.includes(a))

  return (
    <div className="card wide">
      <div className="head">
        <h1>{me.patient.name} 님의 예약</h1>
        <button className="link" type="button" onClick={leave}>나가기</button>
      </div>
      {notice && <p className="alert ok" role="status">{notice}</p>}

      {upcoming.length === 0 && <p className="muted">{messages.patient.noAppointments}</p>}
      {upcoming.map((a) => (
        <article className="appt" key={a.id}>
          <div>
            <b>{kdate(a.date)} <span className="num">{a.time}</span></b>
            <span>{a.doctorName} 선생님</span>
          </div>
          <Link className="btn ghost" to={`/c/${clinic.slug}/my/${a.id}`}>시간 변경</Link>
        </article>
      ))}

      {past.length > 0 && (
        <>
          <h2>지난 예약</h2>
          <table className="grid">
            <tbody>
              {past.map((a) => (
                <tr key={a.id}><td>{kdate(a.date)}</td><td className="num">{a.time}</td><td>{a.doctorName}</td>
                  <td><span className={'tag ' + STATUS_CLASS[a.status]}>{a.status}</span></td></tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  )
}
