import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Profile } from '@/types/domain'
import { extractErrorMessage } from './errors'
import { queryClient } from './query'
import { supabase } from './supabase'

interface AuthContextValue {
  session: Session | null
  profile: Profile | null
  loading: boolean
  signIn(email: string, password: string): Promise<void>
  signOut(): Promise<void>
  refreshProfile(): Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  const loadProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id,nama_lengkap,nik,alamat,rt_id,rw_id,role,no_hp,created_at,rt(kode,nama),rw(kode,nama)')
      .eq('id', userId)
      .maybeSingle()
    if (error) throw error
    if (!data) {
      setProfile(null)
      throw new Error('Profil akun tidak ditemukan. Hubungi administrator desa.')
    }
    setProfile(data as Profile)
  }, [])

  const refreshProfile = useCallback(async () => {
    const { data: { session: currentSession } } = await supabase.auth.getSession()
    if (!currentSession?.user.id) {
      setProfile(null)
      return
    }
    await loadProfile(currentSession.user.id)
  }, [loadProfile])

  useEffect(() => {
    let active = true
    const applySession = async (nextSession: Session | null) => {
      if (!active) return
      setSession(nextSession)
      if (!nextSession) {
        setProfile(null)
        setLoading(false)
        return
      }
      setLoading(true)
      try {
        await loadProfile(nextSession.user.id)
      } catch {
        if (active) setProfile(null)
      } finally {
        if (active) setLoading(false)
      }
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void applySession(nextSession)
    })
    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) throw error
      return applySession(data.session)
    }).catch(() => {
      if (active) {
        setSession(null)
        setProfile(null)
        setLoading(false)
      }
    })
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [loadProfile])

  const signIn = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw new Error(extractErrorMessage(error))
    if (!data.session) throw new Error('Sesi masuk tidak ditemukan. Silakan coba lagi.')
    setSession(data.session)
    try {
      await loadProfile(data.session.user.id)
    } catch (error) {
      await supabase.auth.signOut()
      setSession(null)
      setProfile(null)
      throw error instanceof Error ? error : new Error(extractErrorMessage(error))
    }
  }, [loadProfile])

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    setSession(null)
    setProfile(null)
    queryClient.clear()
  }, [])

  const value = { session, profile, loading, signIn, signOut, refreshProfile }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components -- The context hook belongs to the provider API.
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth harus digunakan di dalam AuthProvider.')
  return context
}
