import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AdminHome } from './admin/AdminHome'
import { AdminLayout } from './admin/AdminLayout'
import { LoginPage } from './admin/LoginPage'
import { AlumnosPage } from './portal/AlumnosPage'
import { HomePage } from './portal/HomePage'
import { PortalLayout } from './portal/PortalLayout'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <PortalLayout landing />,
    children: [{ index: true, element: <HomePage /> }],
  },
  {
    path: '/alumnos',
    element: <PortalLayout landing={false} />,
    children: [{ index: true, element: <AlumnosPage /> }],
  },
  { path: '/admin/login', element: <LoginPage /> },
  {
    path: '/admin',
    element: <AdminLayout />,
    children: [{ index: true, element: <AdminHome /> }],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
