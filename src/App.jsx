import { useState, useEffect } from 'react'
import { supabase } from './lib/supabase'
import LoginScreen from './components/LoginScreen'
import ListScreen from './components/ListScreen'
import CreateScreen from './components/CreateScreen'
import DetailScreen from './components/DetailScreen'
import ArchiveScreen from './components/ArchiveScreen'

function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [screen, setScreen] = useState('login')
  const [selectedHabit, setSelectedHabit] = useState(null)

  useEffect(() => {
    checkSession()

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null)
        if (session?.user) {
          setScreen('list')
        } else {
          setScreen('login')
        }
      }
    )

    return () => {
      authListener?.subscription?.unsubscribe()
    }
  }, [])

  const checkSession = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      setUser(session?.user ?? null)
      if (session?.user) {
        setScreen('list')
      }
    } catch (error) {
      console.error('Error checking session:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogin = (user) => {
    setUser(user)
    setScreen('list')
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setUser(null)
    setScreen('login')
  }

  const handleNavigate = (newScreen, data = null) => {
    if (newScreen === 'detail') {
      setSelectedHabit(data)
    }
    setScreen(newScreen)
  }

  const handleBack = () => {
    setScreen('list')
    setSelectedHabit(null)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-white">Загрузка...</div>
      </div>
    )
  }

  if (!user && screen === 'login') {
    return <LoginScreen onLogin={handleLogin} />
  }

  switch (screen) {
    case 'list':
      return (
        <ListScreen
          user={user}
          onNavigate={handleNavigate}
          onLogout={handleLogout}
        />
      )
    case 'create':
      return (
        <CreateScreen
          user={user}
          onNavigate={handleNavigate}
          onBack={handleBack}
        />
      )
    case 'detail':
      return (
        <DetailScreen
          habit={selectedHabit}
          onBack={handleBack}
        />
      )
    case 'archive':
      return (
        <ArchiveScreen
          user={user}
          onBack={handleBack}
          onNavigate={handleNavigate}
        />
      )
    default:
      return <LoginScreen onLogin={handleLogin} />
  }
}

export default App
