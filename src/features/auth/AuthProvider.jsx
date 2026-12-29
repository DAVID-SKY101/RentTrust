import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
  const profileRequest = useRef(0)

  const refreshProfile = useCallback(async (userId) => {
    const requestId = ++profileRequest.current
    if (!userId) {
      setProfile(null)
      return
    }
    setProfileError('')
    try {
      const nextProfile = await loadProfile(userId)
      if (requestId === profileRequest.current) setProfile(nextProfile)
    } catch (error) {
      if (requestId === profileRequest.current) {
        setProfile(null)
        setProfileError(error.message || 'Your profile could not be loaded.')
      }
    }
  }, [])

  useEffect(() => {
    let mounted = true
    let authEvents = 0

    function applySession(nextSession) {
      setSession(nextSession)
      setReady(true)
      if (nextSession?.user) {
        const userId = nextSession.user.id
        Promise.resolve().then(() => {
          if (mounted) void refreshProfile(userId)
        })
      } else {
        profileRequest.current += 1
        setProfile(null)
        setProfileError('')
      }
    }

    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return
      // Ignore a delayed initial event if a sign-in or refresh event already arrived.
      if (event === 'INITIAL_SESSION' && authEvents > 0) return
      authEvents += 1
      applySession(nextSession)
    })

    supabase.auth.getSession().then(({ data: sessionData, error }) => {
      if (!mounted || authEvents > 0) return
      if (error) setProfileError(error.message)
      applySession(error ? null : sessionData.session)
    }).catch((error) => {
      if (!mounted || authEvents > 0) return
      setProfileError(error.message || 'Your RentTrust session could not be loaded.')
      applySession(null)
    })

    return () => {
      mounted = false
      profileRequest.current += 1
      data.subscription.unsubscribe()
    }
  }, [refreshProfile])

  async function signIn(email, password, role, organizationCode) {
    const result = await supabase.auth.signInWithPassword({ email, password })
    if (result.error) throw result.error

    const user = result.data.user
    if (user) {
      const profileResult = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()
      if (profileResult.error) {
        await supabase.auth.signOut()
        throw profileResult.error
      }

      const actualRole = profileResult.data.role === 'property_manager' ? 'landlord' : profileResult.data.role
      if (actualRole !== role) {
        await supabase.auth.signOut()
        throw new Error(`This account is registered as ${actualRole || 'another role'}, not ${role}.`)
      }

      const code = organizationCode || user.user_metadata?.organization_code
      if (role === 'tenant' && code) {
        const joinResult = await supabase.rpc('join_organization_by_code', {
          p_code: code,
          p_role: 'tenant',
        })
        if (joinResult.error) {
          await supabase.auth.signOut()
          throw joinResult.error
        }
      }
    }

    return result.data
  }

  async function signUp(email, password, fullName, role, organizationCode) {
    const result = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role,
          organization_code: role === 'tenant' ? organizationCode || null : null,
        },
      },
    })
    if (result.error) throw result.error

    if (result.data.session && role === 'tenant' && organizationCode) {
      const joinResult = await supabase.rpc('join_organization_by_code', {
        p_code: organizationCode,
        p_role: 'tenant',
      })
      if (joinResult.error) {
        await supabase.auth.signOut()
        throw joinResult.error
      }
    }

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
