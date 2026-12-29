import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { AlertCircle, Eye, EyeOff, LockKeyhole, Mail, User } from 'lucide-react'
import logo from '../../assets/renttrust-logo.png'
import { useAuth } from './authContext'

export default function LoginPage() {
  const navigate = useNavigate()
  const { user, ready, signIn, signUp } = useAuth()
  const [mode, setMode] = useState('signin')
  const [showPassword, setShowPassword] = useState(false)
  const [values, setValues] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'landlord',
    organizationCode: '',
  })
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (ready && user && !loading && !error) navigate('/dashboard', { replace: true })
  }, [ready, user, loading, error, navigate])

  if (ready && user && !loading && !error) return <Navigate to="/dashboard" replace />

  async function submit(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    if (!values.email || !values.password || (mode === 'signup' && !values.fullName)) {
      setError('Complete all required fields.')
      return
    }
    if (mode === 'signup' && values.role === 'tenant' && !values.organizationCode.trim()) {
      setError('Enter the landlord invitation code to request tenancy approval.')
      return
    }
    setLoading(true)
    try {
      if (mode === 'signin') {
        await signIn(values.email, values.password, values.role, values.organizationCode)
      } else {
        const result = await signUp(
          values.email,
          values.password,
          values.fullName,
          values.role,
          values.organizationCode,
        )
        if (result.user && !result.session) {
          setMessage('Account created. Check your email to confirm your address before signing in.')
          setMode('signin')
        }
      }
    } catch (authError) {
      setError(authError.message || 'Authentication failed.')
    } finally {
      setLoading(false)
    }
  }

  if (!ready) return <main className="auth-loading">Loading your RentTrust session...</main>

  return (
    <main className="auth-page">
      <section className="auth-card">
        <img src={logo} alt="RentTrust" />
        <span className="section-kicker">Secure workspace</span>
        <h1>{mode === 'signin' ? 'Welcome back' : 'Create your account'}</h1>
        <p>{mode === 'signin' ? 'Sign in to your RentTrust workspace.' : values.role === 'tenant' ? 'Create your own password and enter your landlord invitation code to request approval.' : 'Create your landlord or tenant account.'}</p>
        <div className="auth-tabs">
          <button className={mode === 'signin' ? 'active' : ''} onClick={() => { setMode('signin'); setError(''); setMessage('') }}>Sign in</button>
          <button className={mode === 'signup' ? 'active' : ''} onClick={() => { setMode('signup'); setError(''); setMessage('') }}>Create account</button>
        </div>
        <form onSubmit={submit} className="auth-form">
          <fieldset className="role-selector">
            <legend>Account type</legend>
            <div>
              <button type="button" className={values.role === 'landlord' ? 'active' : ''} onClick={() => setValues({ ...values, role: 'landlord', organizationCode: '' })}>Landlord</button>
              <button type="button" className={values.role === 'tenant' ? 'active' : ''} onClick={() => setValues({ ...values, role: 'tenant' })}>Tenant</button>
            </div>
          </fieldset>
          {mode === 'signup' && <label><span>Full name</span><div><User size={16} /><input value={values.fullName} onChange={(event) => setValues({ ...values, fullName: event.target.value })} autoComplete="name" /></div></label>}
          <label><span>Email address</span><div><Mail size={16} /><input type="email" value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} autoComplete="email" /></div></label>
          <label><span>Password</span><div><LockKeyhole size={16} /><input type={showPassword ? 'text' : 'password'} value={values.password} onChange={(event) => setValues({ ...values, password: event.target.value })} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
          {values.role === 'tenant' && <label><span>Landlord invitation code</span><div><User size={16} /><input value={values.organizationCode} onChange={(event) => setValues({ ...values, organizationCode: event.target.value.trim() })} placeholder="RentTrust-000000" autoComplete="off" /></div></label>}
          {error && <div className="form-error"><AlertCircle size={15} />{error}</div>}
          {message && <div className="auth-message">{message}</div>}
          <button className="primary-button" disabled={loading}>{loading ? 'Please wait...' : mode === 'signin' ? 'Sign in' : 'Create account'}</button>
        </form>
      </section>
    </main>
  )
}
