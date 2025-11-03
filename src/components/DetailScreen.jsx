import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

export default function DetailScreen({ habit: initialHabit, onBack }) {
  const [habit, setHabit] = useState(initialHabit)
  const [showNoteModal, setShowNoteModal] = useState(false)
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(false)

  const today = new Date().toISOString().split('T')[0]
  const todayStatus = habit.completed_days?.[today]?.status

  const updateHabit = async (updates) => {
    try {
      const { data, error } = await supabase
        .from('habits')
        .update(updates)
        .eq('id', habit.id)
        .select()

      if (error) throw error
      if (data && data[0]) {
        setHabit(data[0])
      }
    } catch (error) {
      console.error('Error updating habit:', error)
    }
  }

  const markDay = async (status) => {
    setLoading(true)
    const updatedDays = {
      ...habit.completed_days,
      [today]: {
        status,
        note: '',
        timestamp: new Date().toISOString(),
      },
    }

    if (status === 'completed') {
      setShowNoteModal(true)
      setNote('')
    } else {
      await updateHabit({ completed_days: updatedDays })
    }
    setLoading(false)
  }

  const saveNote = async () => {
    const updatedDays = {
      ...habit.completed_days,
      [today]: {
        status: 'completed',
        note,
        timestamp: new Date().toISOString(),
      },
    }

    await updateHabit({ completed_days: updatedDays })
    setShowNoteModal(false)
    setNote('')
  }

  const toggleDay = async (dateStr) => {
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
    const clickedDate = new Date(dateStr)

    if (clickedDate < sevenDaysAgo || dateStr > today) {
      return
    }

    const currentStatus = habit.completed_days?.[dateStr]?.status
    const newStatus = currentStatus === 'completed' ? null : 'completed'

    const updatedDays = { ...habit.completed_days }
    if (newStatus === null) {
      delete updatedDays[dateStr]
    } else {
      updatedDays[dateStr] = {
        status: newStatus,
        note: '',
        timestamp: new Date().toISOString(),
      }
    }

    await updateHabit({ completed_days: updatedDays })
  }

  const getProgress = () => {
    const completedDays = habit.completed_days || {}
    const start = new Date(habit.start_date)
    const todayDate = new Date()

    let totalPastDays = 0
    let completedCount = 0
    let partialCount = 0

    for (let d = new Date(start); d <= todayDate; d.setDate(d.getDate() + 1)) {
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

  const getCurrentStreak = () => {
    const completedDays = habit.completed_days || {}
    let streak = 0

    for (let i = 0; i < 100; i++) {
      const date = new Date()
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

  const getLongestStreak = () => {
    const completedDays = habit.completed_days || {}
    const start = new Date(habit.start_date)
    const todayDate = new Date()

    let maxStreak = 0
    let currentStreak = 0

    for (let d = new Date(start); d <= todayDate; d.setDate(d.getDate() + 1)) {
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

  const getSkipsRemaining = () => {
    const completedDays = habit.completed_days || {}
    let skips = 0

    Object.values(completedDays).forEach((day) => {
      if (day.status === 'skipped') {
        skips++
      }
    })

    return Math.max(0, 2 - skips)
  }

  const renderCalendar = () => {
    const start = new Date(habit.start_date)
    const end = new Date(habit.end_date)
    const days = []
    const completedDays = habit.completed_days || {}

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0]
      const status = completedDays[dateStr]?.status
      const isFuture = dateStr > today
      const isToday = dateStr === today

      let bgClass = 'bg-zinc-800'
      if (isFuture) {
        bgClass = 'bg-zinc-950'
      } else if (status === 'completed') {
        bgClass = 'bg-orange-500'
      } else if (status === 'partial') {
        bgClass = 'bg-orange-500/50'
      } else if (status === 'skipped') {
        bgClass = 'bg-zinc-700'
      }

      const sevenDaysAgo = new Date()
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
      const canEdit = d >= sevenDaysAgo && dateStr <= today

      days.push(
        <div
          key={dateStr}
          onClick={() => canEdit && toggleDay(dateStr)}
          className={`aspect-square ${bgClass} rounded ${
            isToday ? 'ring-2 ring-orange-500' : ''
          } ${canEdit ? 'cursor-pointer hover:opacity-80' : 'cursor-default'} transition-opacity`}
        />
      )
    }

    return days
  }

  const progress = getProgress()
  const currentStreak = getCurrentStreak()
  const longestStreak = getLongestStreak()
  const skipsRemaining = getSkipsRemaining()

  // SVG круг прогресса
  const radius = 80
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (progress.percentage / 100) * circumference

  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-xl mx-auto p-4">
        <div className="flex items-center gap-4 mb-6">
          <button onClick={onBack} className="text-white text-2xl">
            ←
          </button>
          <div>
            <h1 className="text-2xl font-bold text-white">{habit.name}</h1>
            <p className="text-zinc-400">{habit.duration} дней</p>
          </div>
        </div>

        {/* Круг прогресса */}
        <div className="flex justify-center mb-8">
          <div className="relative">
            <svg width="200" height="200" className="transform -rotate-90">
              <circle
                cx="100"
                cy="100"
                r={radius}
                stroke="#27272a"
                strokeWidth="12"
                fill="none"
              />
              <circle
                cx="100"
                cy="100"
                r={radius}
                stroke="#f97316"
                strokeWidth="12"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                strokeLinecap="round"
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-4xl font-bold text-white">
                {progress.completed}/{progress.total}
              </div>
              <div className="text-zinc-400">{progress.percentage}%</div>
            </div>
          </div>
        </div>

        {/* Статистика */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-zinc-950 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-white">{currentStreak}</div>
            <div className="text-zinc-400 text-sm">Текущая серия</div>
          </div>
          <div className="bg-zinc-950 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-white">{longestStreak}</div>
            <div className="text-zinc-400 text-sm">Рекорд</div>
          </div>
          <div className="bg-zinc-950 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-white">{skipsRemaining}</div>
            <div className="text-zinc-400 text-sm">Пропусков</div>
          </div>
        </div>

        {/* Кнопки отметки */}
        {!todayStatus ? (
          <div className="space-y-2 mb-6">
            <button
              onClick={() => markDay('completed')}
              disabled={loading}
              className="w-full bg-white text-black py-3 rounded font-medium hover:bg-zinc-200 disabled:opacity-50"
            >
              Выполнено полностью
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => markDay('partial')}
                disabled={loading}
                className="bg-zinc-800 text-white py-2 rounded hover:bg-zinc-700 disabled:opacity-50"
              >
                Выполнено частично
              </button>
              <button
                onClick={() => markDay('skipped')}
                disabled={loading}
                className="bg-zinc-800 text-white py-2 rounded hover:bg-zinc-700 disabled:opacity-50"
              >
                Пропустить
              </button>
            </div>
          </div>
        ) : (
          <div className="mb-6">
            <button
              disabled
              className="w-full bg-green-500 text-white py-3 rounded font-medium opacity-75 cursor-not-allowed"
            >
              ✓ Привычка закрыта
            </button>
          </div>
        )}

        {/* Календарь */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
          <h3 className="text-white font-medium mb-4">Календарь</h3>
          <div className="grid grid-cols-7 gap-2">{renderCalendar()}</div>
          <div className="mt-4 flex flex-wrap gap-3 text-xs text-zinc-400">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-orange-500 rounded" />
              Выполнено
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-orange-500/50 rounded" />
              Частично
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-zinc-700 rounded" />
              Пропущено
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-zinc-950 rounded" />
              Будущее
            </div>
          </div>
        </div>
      </div>

      {/* Модальное окно для заметки */}
      {showNoteModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 w-full max-w-md">
            <h3 className="text-white font-medium mb-4">Добавить заметку</h3>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Опишите, как прошёл день (опционально)"
              className="w-full bg-zinc-800 border border-zinc-700 rounded px-4 py-3 text-white focus:outline-none focus:border-orange-500 mb-4 resize-none"
              rows="4"
            />
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setShowNoteModal(false)
                  setNote('')
                }}
                className="flex-1 bg-zinc-800 text-white py-2 rounded hover:bg-zinc-700"
              >
                Отмена
              </button>
              <button
                onClick={saveNote}
                className="flex-1 bg-white text-black py-2 rounded font-medium hover:bg-zinc-200"
              >
                Сохранить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
