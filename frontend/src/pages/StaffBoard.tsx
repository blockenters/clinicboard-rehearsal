import type { Appointment } from '@clinicboard/contracts'
import { Link, useSearchParams } from 'react-router-dom'
import { useLoad } from '../api.ts'
import { messages } from '../copy/messages.ts'
import { kdateLong, shiftWeekday, STATUS_CLASS } from '../format.ts'
import { useStaff } from './StaffLayout.tsx'

export default function StaffBoard() {
  const { today } = useStaff()
  const [params, setParams] = useSearchParams()
  const date = params.get('date') || today
  const { data } = useLoad<{ date: string; appointments: Appointment[] }>(`/api/staff/appointments?date=${date}`)
  const list = data?.appointments ?? []
  const live = list.filter((a) => a.status === '예약됨').length

  return (
    <>
      <div className="toolbar">
        <Link className="btn ghost" to={`/staff?date=${shiftWeekday(date, -1)}`}>이전</Link>
        <h1>{kdateLong(date)}</h1>
        <Link className="btn ghost" to={`/staff?date=${shiftWeekday(date, 1)}`}>다음</Link>
        <Link className="btn ghost" to="/staff">오늘</Link>
        <input type="date" value={date} onChange={(e) => e.target.value && setParams({ date: e.target.value })} aria-label="날짜 고르기" />
        <span className="count">예약 <b>{live}</b>건 / 전체 {list.length}건</span>
      </div>
      <table className="grid">
        <thead>
          <tr><th>시간</th><th>의사</th><th>환자</th><th>환자번호</th><th>연락처</th><th>상태</th><th></th></tr>
        </thead>
        <tbody>
          {list.map((a) => (
            <tr key={a.id} className={a.status === '취소' ? 'dim' : ''}>
              <td className="num">{a.time}</td>
              <td>{a.doctorName}</td>
              <td><b>{a.patientName}</b></td>
              <td className="num">{a.patientId}</td>
              <td className="num">{a.patientPhone}</td>
              <td><span className={'tag ' + STATUS_CLASS[a.status]}>{a.status}</span></td>
              <td className="right"><Link to={`/staff/appointments/${a.id}`}>{a.status === '예약됨' ? '상세·변경' : '상세'}</Link></td>
            </tr>
          ))}
          {data && list.length === 0 && <tr><td colSpan={7} className="empty">{messages.staff.noAppointments}</td></tr>}
        </tbody>
      </table>
    </>
  )
}
