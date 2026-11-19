import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { Loader2 } from 'lucide-react'

const AuthCallback: React.FC = () => {
  const navigate = useNavigate()

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        // Always resolve the OAuth session in this window first (shared storage with opener).
        const { data, error } = await supabase.auth.getSession()

        if (error) {
          console.error('Erreur lors de la récupération de la session:', error)
          if (window.opener && !window.opener.closed) {
            window.opener.postMessage(
              { type: 'GOOGLE_AUTH_ERROR', error: error.message },
              window.location.origin,
            )
            window.close()
            return
          }
          navigate('/supabase-login?error=auth_error')
          return
        }

        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(
            { type: data.session ? 'GOOGLE_AUTH_SUCCESS' : 'GOOGLE_AUTH_ERROR', error: data.session ? undefined : 'No session' },
            window.location.origin,
          )
          window.close()
          return
        }

        if (data.session) {
          navigate('/dashboard')
        } else {
          navigate('/supabase-login')
        }
      } catch (error: unknown) {
        console.error("Erreur dans le callback d'authentification:", error)
        const message = error instanceof Error ? error.message : 'Authentication error'
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage({ type: 'GOOGLE_AUTH_ERROR', error: message }, window.location.origin)
          window.close()
        } else {
          navigate('/supabase-login?error=auth_error')
        }
      }
    }

    handleAuthCallback()
  }, [navigate])

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center">
      <div className="text-center">
        <div className="flex items-center justify-center mb-4">
          <Loader2 className="h-8 w-8 animate-spin text-white" />
        </div>
        <h2 className="text-xl font-semibold text-white mb-2">
          Finishing sign-in...
        </h2>
        <p className="text-white/70">
          Please wait while we sign you in.
        </p>
      </div>
    </div>
  )
}

export default AuthCallback
