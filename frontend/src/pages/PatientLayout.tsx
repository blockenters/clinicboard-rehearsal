import type { Clinic } from '@clinicboard/contracts'
import { Outlet, useOutletContext, useParams } from 'react-router-dom'
import { useLoad } from '../api.ts'

export const useClinic = () => useOutletContext<Clinic>()

/** 의원마다 주소가 따로 있는 환자용 화면 (/c/의원주소) */
export default function PatientLayout() {
  const { slug } = useParams()
  const { data: clinic, error } = useLoad<Clinic>(`/api/clinics/${slug}`)

  if (error) return <div className="patient"><main><p className="alert error">없는 주소입니다.</p></main></div>
  if (!clinic) return null
  return (
    <div className="patient">
      <header>
        <strong>{clinic.name}</strong>
        <span className="num">{clinic.phone}</span>
      </header>
      <main>
        <Outlet context={clinic} />
      </main>
      <footer>진료 시간 평일 {clinic.open}~{clinic.close} (점심 {clinic.lunchStart}~{clinic.lunchEnd}) · 클리닉보드로 운영합니다</footer>
    </div>
  )
}
