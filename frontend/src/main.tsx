import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Landing from './pages/Landing.tsx'
import PatientChange from './pages/PatientChange.tsx'
import PatientLayout from './pages/PatientLayout.tsx'
import PatientMy from './pages/PatientMy.tsx'
import PatientVerify from './pages/PatientVerify.tsx'
import StaffAppointment from './pages/StaffAppointment.tsx'
import StaffBoard from './pages/StaffBoard.tsx'
import StaffLayout from './pages/StaffLayout.tsx'
import StaffLogin from './pages/StaffLogin.tsx'
import StaffPatients from './pages/StaffPatients.tsx'
import './style.css'

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/staff/login" element={<StaffLogin />} />
      <Route path="/staff" element={<StaffLayout />}>
        <Route index element={<StaffBoard />} />
        <Route path="appointments/:id" element={<StaffAppointment />} />
        <Route path="patients" element={<StaffPatients />} />
      </Route>
      <Route path="/c/:slug" element={<PatientLayout />}>
        <Route index element={<PatientVerify />} />
        <Route path="my" element={<PatientMy />} />
        <Route path="my/:id" element={<PatientChange />} />
      </Route>
    </Routes>
  </BrowserRouter>,
)
