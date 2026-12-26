import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { AuthContext } from './authContext'

async function loadProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()
  if (error) throw error
  return data
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [ready, setReady] = useState(false)
  const [profileError, setProfileError] = useState('')

  const refreshProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null)
      return
    }
    setProfileError('')
    try {
      setProfile(await loadProfile(userId))
    } catch (error) {
      setProfile(null)
      setProfileError(error.message || 'Your profile could not be loaded.')
    }
  }, [])

  useEffect(() => {
    let mounted = true

    async function initialise() {
      const { data, error } = await supabase.auth.getSession()
      if (!mounted) return
      if (error) {
        setProfileError(error.message)
        setReady(true)
        return
      }
      setSession(data.session)
      setReady(true)
      if (data.session?.user) {
        await refreshProfile(data.session.user.id)
      }
    }

    initialise()
    const { data } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) return
      setSession(nextSession)
      setReady(true)
      if (nextSession?.user) {
        await refreshProfile(nextSession.user.id)
      } else {
        setProfile(null)
        setProfileError('')
      }
    })

    return () => {
      mounted = false
      data.subscription.unsubscribe()
    }
  }, [refreshProfile])

  async function signIn(email, password) {
    const result = await supabase.auth.signInWithPassword({ email, password })
    if (result.error) throw result.error
    return result.data
  }

  async function signUp(email, password, fullName) {
    const result = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    })
    if (result.error) throw result.error
    return result.data
  }

  async function signOut() {
    const result = await supabase.auth.signOut()
    if (result.error) throw result.error
  }

  const value = useMemo(() => ({
    session,
    user: session?.user ?? null,
    profile,
    ready,
    profileError,
    signIn,
    signUp,
    signOut,
    refreshProfile,
  }), [session, profile, ready, profileError, refreshProfile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
