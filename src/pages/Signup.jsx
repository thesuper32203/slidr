import { Navigate } from 'react-router-dom'

// Google OAuth handles both sign-up and sign-in in one flow
export default function Signup() {
  return <Navigate to="/login" replace />
}
