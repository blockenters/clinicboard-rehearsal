import type { Clinic, Doctor } from '@clinicboard/contracts'
import { useEffect } from 'react'
import { NavLink, Outlet, useNavigate, useOutletContext } from 'react-router-dom'
import { post, useLoad } from '../api.ts'

export interface StaffContext {
  staff: { id: string; name: string; role: string }
  clinic: Clinic
  doctors: Doctor[]
  today: string
}

export const useStaff = () => useOutletContext<StaffContext>()

export default function StaffLayout() {
  const navigate = useNavigate()
  const { data, error } = useLoad<StaffContext>('/api/staff/me')

  useEffect(() => {
    if (error?.status === 401) navigate('/staff/login', { replace: true })
  }, [error, navigate])

  async function logout() {
    await post('/api/staff/logout')
    navigate('/staff/login')
  }

  if (!data) return null
  return (
    <div className="staff">
      <header className="topbar">
        <span className="brand">클리닉보드</span>
        <span className="clinic">{data.clinic.name}</span>
        <nav>
          <NavLink to="/staff" end>예약 현황</NavLink>
          <NavLink to="/staff/patients">환자</NavLink>
        </nav>
        <span className="who">{data.staff.name} ({data.staff.role})</span>
        <button className="link" type="button" onClick={logout}>로그아웃</button>
      </header>
      <main>
        <Outlet context={data} />
      </main>
    </div>
  )
}
