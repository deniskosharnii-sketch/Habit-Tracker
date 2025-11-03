import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function ArchiveScreen({ user, onBack, onNavigate }) {
  const [habits, setHabits] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadArchivedHabits()
  }, [])

  const loadArchivedHabits = async () => {
    try {
      const { data, error } = await supabase
        .from('habits')
        .select('*')
        .eq('user_id', user.id)
        .eq('archived', true)
        .order('archived_at', { ascending: false })

      if (error) throw error
      setHabits(data)
    } catch (error) {
      console.error('Error loading archived habits:', error)
    } finally {
      setLoading(false)
    }
  }

  const calculateProgress = (habit) => {
    const completedDays = habit.completed_days || {}
    const start = new Date(habit.start_date)
    const end = new Date(habit.end_date)

    let totalDays = 0
    let completedCount = 0
    let partialCount = 0

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0]
      totalDays++

      if (completedDays[dateStr]?.status === 'completed') {
        completedCount++
      } else if (completedDays[dateStr]?.status === 'partial') {
        partialCount++
      }
    }

    const percentage = totalDays > 0
      ? ((completedCount + partialCount * 0.5) / totalDays) * 100
      : 0

    return Math.round(percentage)
  }

  const resumeHabit = async (habit) => {
    try {
      const today = new Date().toISOString().split('T')[0]
      const end = new Date()
      end.setDate(end.getDate() + habit.duration)
      const endDate = end.toISOString().split('T')[0]

      const { data, error } = await supabase
        .from('habits')
        .insert([
          {
            user_id: user.id,
            name: habit.name,
            duration: habit.duration,
            start_date: today,
            end_date: endDate,
            completed_days: {},
            archived: false,
          },
        ])
        .select()

      if (error) throw error

      alert('Привычка возобновлена!')
      onNavigate('list')
    } catch (error) {
      console.error('Error resuming habit:', error)
      alert('Ошибка при возобновлении привычки')
    }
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
        <div className="flex items-center gap-4 mb-6">
          <button onClick={onBack} className="text-white text-2xl">
            ←
          </button>
          <h1 className="text-2xl font-bold text-white">Архив</h1>
        </div>

        {habits.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-zinc-400">Архив пуст</p>
          </div>
        ) : (
          <div className="space-y-4">
            {habits.map((habit) => {
              const progress = calculateProgress(habit)
              const isCompleted = habit.archived_reason === 'completed'
              const isFailed = habit.archived_reason === 'failed'

              return (
                <div
                  key={habit.id}
                  className="bg-zinc-900 border border-zinc-800 rounded-lg p-4"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="text-white font-medium text-lg">
                        {habit.name}
                      </h3>
                      <p className="text-zinc-400 text-sm">
                        {habit.duration} дней
                      </p>
                    </div>
                    <div
                      className={`px-3 py-1 rounded text-sm ${
                        isCompleted
                          ? 'bg-green-500/20 text-green-500'
                          : 'bg-red-500/20 text-red-500'
                      }`}
                    >
                      {isCompleted ? 'Завершено' : 'Провалено'}
                    </div>
                  </div>

                  <div className="mb-3">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-zinc-400">Прогресс</span>
                      <span className="text-white font-medium">
                        {progress}%
                      </span>
                    </div>
                    <div className="w-full bg-zinc-800 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          isCompleted ? 'bg-green-500' : 'bg-red-500'
                        }`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  <button
                    onClick={() => resumeHabit(habit)}
                    className="w-full bg-zinc-800 text-white py-2 rounded hover:bg-zinc-700 transition-colors"
                  >
                    Возобновить
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
