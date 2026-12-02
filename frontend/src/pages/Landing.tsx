import { Link } from 'react-router-dom'
import { messages } from '../copy/messages.ts'

const CLINICS = [
  { slug: 'malgeunsup', name: '맑은숲내과의원' },
  { slug: 'dodam', name: '도담정형외과의원' },
  { slug: 'haneulbit', name: '하늘빛피부과의원' },
]

export default function Landing() {
  return (
    <div className="landing">
      <header>
        <span className="brand">클리닉보드</span>
        <Link className="btn" to="/staff/login">의원 직원 로그인</Link>
      </header>
      <main>
        <h1>{messages.landing.lead}</h1>
        <div className="two">
          <section>
            <h2>의원 직원</h2>
            <p>{messages.landing.staff}</p>
            <Link to="/staff/login">예약 관리 화면으로</Link>
          </section>
          <section>
            <h2>환자</h2>
            <p>{messages.landing.patient}</p>
            <ul>
              {CLINICS.map((c) => (
                <li key={c.slug}><Link to={`/c/${c.slug}`}>{c.name} 예약 확인</Link></li>
              ))}
            </ul>
          </section>
        </div>
        <p className="note">{messages.landing.demo}</p>
      </main>
    </div>
  )
}
