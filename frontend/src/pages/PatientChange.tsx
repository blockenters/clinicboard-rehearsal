import type { Appointment } from '@clinicboard/contracts'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ApiError, post, useLoad } from '../api.ts'
import { errorMessage, messages } from '../copy/messages.ts'
import { kdate, kdateLong } from '../format.ts'
import { useClinic } from './PatientLayout.tsx'
import SlotPicker from './SlotPicker.tsx'

export default function PatientChange() {
  const clinic = useClinic()
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: a, error: loadError } = useLoad<Appointment>(`/api/patient/appointments/${id}`)
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [error, setError] = useState('')
  const { data: slots } = useLoad<string[]>(a && date ? `/api/patient/slots?doctorId=${a.doctorId}&date=${date}` : null)

  useEffect(() => {
    if (loadError?.status === 401) navigate(`/c/${clinic.slug}`, { replace: true })
  }, [loadError, navigate, clinic.slug])

  async function submit() {
    try {
      await post(`/api/patient/appointments/${id}/reschedule`, { date, time })
      navigate(`/c/${clinic.slug}/my`, { state: { notice: messages.patient.rescheduled } })
    } catch (err) {
      const e = err as ApiError
      setError(errorMessage(e.code, e.message))
    }
  }

  if (loadError && loadError.status !== 401) {
    return <div className="card"><p className="alert error">{errorMessage(loadError.code, loadError.message)}</p></div>
  }
  if (!a) return null
  return (
    <div className="card wide">
      <h1>예약 시간 변경</h1>
      <dl className="kv">
        <dt>지금 예약</dt><dd><b>{kdateLong(a.date)} <span className="num">{a.time}</span></b></dd>
        <dt>의사</dt><dd>{a.doctorName} 선생님</dd>
      </dl>
      {error && <p className="alert error" role="alert">{error} {messages.patient.callClinic(clinic.phone)}</p>}
      <label>옮길 날짜
        <input type="date" value={date} onChange={(e) => { setDate(e.target.value); setTime('') }} />
      </label>
      {!date && <p className="muted">{messages.patient.pickDate}</p>}
      {date && slots && slots.length === 0 && <p className="muted">{messages.patient.noSlots}</p>}
      {date && slots && slots.length > 0 && <SlotPicker slots={slots} value={time} onPick={setTime} />}
      <div className="actions">
        <button className="btn" type="button" disabled={!time} onClick={submit}>
          {time ? `${kdate(date)} ${time}으로 변경` : '변경'}
        </button>
        <Link to={`/c/${clinic.slug}/my`}>바꾸지 않고 돌아가기</Link>
      </div>
    </div>
  )
}
