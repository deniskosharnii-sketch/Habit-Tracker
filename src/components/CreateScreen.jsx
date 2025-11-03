import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function CreateScreen({ user, onNavigate, onBack }) {
  const [name, setName] = useState('')
  const [duration, setDuration] = useState(21)
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const durations = [21, 30, 66, 90]

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      // Рассчитываем end_date
      const start = new Date(startDate)
      const end = new Date(start)
      end.setDate(end.getDate() + duration)
      const endDate = end.toISOString().split('T')[0]

      const { data, error } = await supabase
        .from('habits')
        .insert([
          {
            user_id: user.id,
            name,
            duration,
            start_date: startDate,
            end_date: endDate,
            completed_days: {},
            archived: false,
          },
        ])
        .select()

      if (error) throw error

      onBack()
    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-xl mx-auto p-4">
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={onBack}
            className="text-white text-2xl"
          >
            ←
          </button>
          <h1 className="text-2xl font-bold text-white">Новая привычка</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-zinc-400 text-sm mb-2">
              Название привычки
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например: Зарядка по утрам"
              className="w-full bg-zinc-900 border border-zinc-800 rounded px-4 py-3 text-white focus:outline-none focus:border-orange-500"
              required
            />
          </div>

          <div>
            <label className="block text-zinc-400 text-sm mb-3">
              Длительность
            </label>
            <div className="grid grid-cols-4 gap-2">
              {durations.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDuration(d)}
                  className={`py-3 rounded font-medium transition-colors ${
                    duration === d
                      ? 'bg-orange-500 text-white'
                      : 'bg-zinc-900 border border-zinc-800 text-white hover:border-zinc-700'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
            <p className="text-zinc-500 text-xs mt-2">
              {duration === 21 && 'Минимальный срок формирования привычки'}
              {duration === 30 && 'Стандартный месячный челлендж'}
              {duration === 66 && 'Научно доказанный срок формирования'}
              {duration === 90 && 'Для закрепления сложных привычек'}
            </p>
          </div>

          <div>
            <label className="block text-zinc-400 text-sm mb-2">
              Дата начала
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded px-4 py-3 text-white focus:outline-none focus:border-orange-500"
              required
            />
          </div>

          {error && (
            <div className="text-red-500 text-sm">{error}</div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onBack}
              className="flex-1 bg-zinc-800 text-white py-3 rounded font-medium hover:bg-zinc-700"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-white text-black py-3 rounded font-medium hover:bg-zinc-200 disabled:opacity-50"
            >
              {loading ? 'Создание...' : 'Создать'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
