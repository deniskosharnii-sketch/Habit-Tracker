import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function ListScreen({ user, onNavigate, onLogout }) {
  const [habits, setHabits] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadHabits()
  }, [])

  const loadHabits = async () => {
    try {
      const { data, error } = await supabase
        .from('habits')
        .select('*')
        .eq('user_id', user.id)
        .eq('archived', false)
        .order('created_at', { ascending: false })

      if (error) throw error

      // Проверка и автоматическая архивация
      const today = new Date().toISOString().split('T')[0]
      const updatedHabits = []

      for (const habit of data) {
        let shouldUpdate = false
        let updates = {}

        // Проверка на провал (3+ пропуска подряд)
        const skipStreak = getConsecutiveSkips(habit.completed_days)
        if (skipStreak >= 3 && !habit.archived) {
          updates = {
            archived: true,
            archived_reason: 'failed',
            archived_at: new Date().toISOString(),
          }
          shouldUpdate = true
        }

        // Проверка на завершение
        if (habit.end_date < today && !habit.archived) {
          updates = {
            archived: true,
            archived_reason: 'completed',
            archived_at: new Date().toISOString(),
          }
          shouldUpdate = true
        }

        if (shouldUpdate) {
          await supabase
            .from('habits')
            .update(updates)
            .eq('id', habit.id)
        } else {
          updatedHabits.push(habit)
        }
      }

      setHabits(updatedHabits)
    } catch (error) {
      console.error('Error loading habits:', error)
    } finally {
      setLoading(false)
    }
  }

  const getConsecutiveSkips = (completedDays) => {
    const today = new Date()
    let skipCount = 0

    for (let i = 0; i < 10; i++) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]

      if (completedDays[dateStr]?.status === 'skipped') {
        skipCount++
      } else if (completedDays[dateStr]?.status === 'completed') {
        break
      }
    }

    return skipCount
  }

  const calculateProgress = (habit) => {
    const completedDays = habit.completed_days || {}
    const today = new Date()
    const startDate = new Date(habit.start_date)

    let totalPastDays = 0
    let completedCount = 0
    let partialCount = 0

    for (let d = new Date(startDate); d <= today; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0]
      totalPastDays++

      if (completedDays[dateStr]?.status === 'completed') {
        completedCount++
      } else if (completedDays[dateStr]?.status === 'partial') {
        partialCount++
      }
    }

    const percentage = totalPastDays > 0
      ? ((completedCount + partialCount * 0.5) / totalPastDays) * 100
      : 0

    return {
      percentage: Math.round(percentage),
      completed: completedCount,
      total: totalPastDays,
    }
  }

  const getCurrentStreak = (habit) => {
    const completedDays = habit.completed_days || {}
    const today = new Date()
    let streak = 0

    for (let i = 0; i < 100; i++) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]

      if (completedDays[dateStr]?.status === 'completed') {
        streak++
      } else {
        break
      }
    }

    return streak
  }

  const getLongestStreak = (habit) => {
    const completedDays = habit.completed_days || {}
    const startDate = new Date(habit.start_date)
    const today = new Date()

    let maxStreak = 0
    let currentStreak = 0

    for (let d = new Date(startDate); d <= today; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0]

      if (completedDays[dateStr]?.status === 'completed') {
        currentStreak++
        maxStreak = Math.max(maxStreak, currentStreak)
      } else {
        currentStreak = 0
      }
    }

    return maxStreak
  }

  const isTodayCompleted = (habit) => {
    const today = new Date().toISOString().split('T')[0]
    const completedDays = habit.completed_days || {}
    return completedDays[today]?.status === 'completed'
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-white">Загрузка...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-xl mx-auto p-4">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-white">Мои привычки</h1>
          <div className="flex gap-2">
            <button
              onClick={() => onNavigate('archive')}
              className="bg-zinc-800 text-white px-4 py-2 rounded"
            >
              Архив
            </button>
            <button
              onClick={onLogout}
              className="bg-zinc-800 text-white px-4 py-2 rounded"
            >
              Выйти
            </button>
          </div>
        </div>

        {habits.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-zinc-400 mb-4">У вас пока нет привычек</p>
            <button
              onClick={() => onNavigate('create')}
              className="bg-white text-black px-6 py-3 rounded font-medium"
            >
              Создать привычку
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {habits.map((habit) => {
              const progress = calculateProgress(habit)
              const currentStreak = getCurrentStreak(habit)
              const longestStreak = getLongestStreak(habit)
              const todayCompleted = isTodayCompleted(habit)

              return (
                <div
                  key={habit.id}
                  onClick={() => onNavigate('detail', habit)}
                  className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 cursor-pointer hover:border-zinc-700 transition-colors"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="text-white font-medium text-lg">{habit.name}</h3>
                      <p className="text-zinc-400 text-sm">{habit.duration} дней</p>
                    </div>
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-sm ${
                      todayCompleted ? 'bg-green-500 text-white' : 'bg-zinc-700 text-zinc-400'
                    }`}>
                      {todayCompleted ? '✓' : '○'}
                    </div>
                  </div>

                  <div className="mb-3">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-zinc-400">
                        {progress.completed} / {progress.total} дней
                      </span>
                      <span className="text-white font-medium">{progress.percentage}%</span>
                    </div>
                    <div className="w-full bg-zinc-800 rounded-full h-2">
                      <div
                        className="bg-orange-500 h-2 rounded-full transition-all"
                        style={{ width: `${progress.percentage}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex gap-4 text-sm">
                    <div className="flex items-center gap-1">
                      <span>🔥</span>
                      <span className="text-zinc-400">{currentStreak}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>🏆</span>
                      <span className="text-zinc-400">{longestStreak}</span>
                    </div>
                  </div>
                </div>
              )
            })}

            <button
              onClick={() => onNavigate('create')}
              className="w-full bg-zinc-800 text-white py-3 rounded font-medium hover:bg-zinc-700 transition-colors"
            >
              + Создать привычку
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
