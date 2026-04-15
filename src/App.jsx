import { useState, useEffect, useRef } from 'react'
import './App.css'

const STORAGE_KEY = 'task-timer-data'

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : { tasks: [], sessions: [] }
  } catch {
    return { tasks: [], sessions: [] }
  }
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

function formatTime(seconds) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return [h, m, s].map(v => String(v).padStart(2, '0')).join(':')
}

function formatDate(iso) {
  return new Date(iso).toLocaleString('es-ES', {
    day: '2-digit', month: '2-digit', year: '2-digit',
    hour: '2-digit', minute: '2-digit'
  })
}

export default function App() {
  const [data, setData] = useState(loadData)
  const [activeTaskId, setActiveTaskId] = useState(null)
  const [elapsed, setElapsed] = useState(0)
  const [running, setRunning] = useState(false)
  const [newTask, setNewTask] = useState('')
  const [tab, setTab] = useState('tasks')
  const intervalRef = useRef(null)
  const startRef = useRef(null)

  useEffect(() => { saveData(data) }, [data])

  useEffect(() => {
    if (running) {
      startRef.current = Date.now() - elapsed * 1000
      intervalRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now() - startRef.current) / 1000))
      }, 500)
    } else {
      clearInterval(intervalRef.current)
    }
    return () => clearInterval(intervalRef.current)
  }, [running])

  function addTask() {
    const name = newTask.trim()
    if (!name) return
    const task = { id: Date.now(), name, totalSeconds: 0 }
    setData(d => ({ ...d, tasks: [...d.tasks, task] }))
    setNewTask('')
  }

  function deleteTask(id) {
    if (activeTaskId === id) stopTimer(false)
    setData(d => ({
      tasks: d.tasks.filter(t => t.id !== id),
      sessions: d.sessions.filter(s => s.taskId !== id)
    }))
    if (activeTaskId === id) setActiveTaskId(null)
  }

  function selectTask(id) {
    if (running) stopTimer(true)
    setActiveTaskId(id)
    setElapsed(0)
  }

  function startTimer() {
    if (!activeTaskId) return
    setRunning(true)
  }

  function stopTimer(save = true) {
    setRunning(false)
    if (save && elapsed > 0 && activeTaskId) {
      const taskName = data.tasks.find(t => t.id === activeTaskId)?.name ?? ''
      const session = {
        id: Date.now(),
        taskId: activeTaskId,
        taskName,
        seconds: elapsed,
        startedAt: new Date(Date.now() - elapsed * 1000).toISOString(),
        endedAt: new Date().toISOString()
      }
      setData(d => ({
        tasks: d.tasks.map(t =>
          t.id === activeTaskId ? { ...t, totalSeconds: t.totalSeconds + elapsed } : t
        ),
        sessions: [session, ...d.sessions]
      }))
      setElapsed(0)
    }
  }

  function deleteSession(id) {
    const session = data.sessions.find(s => s.id === id)
    if (!session) return
    setData(d => ({
      tasks: d.tasks.map(t =>
        t.id === session.taskId ? { ...t, totalSeconds: Math.max(0, t.totalSeconds - session.seconds) } : t
      ),
      sessions: d.sessions.filter(s => s.id !== id)
    }))
  }

  function exportJSON() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'task-timer-backup.json'
    a.click()
  }

  function importJSON(e) {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ev => {
      try {
        const imported = JSON.parse(ev.target.result)
        if (imported.tasks && imported.sessions) setData(imported)
        else alert('Archivo inválido')
      } catch { alert('Archivo inválido') }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const activeTask = data.tasks.find(t => t.id === activeTaskId)

  return (
    <div className="app">
      <header className="header">
        <h1>⏱ Task Timer</h1>
        <div className="header-actions">
          <button className="btn-ghost" onClick={exportJSON}>⬇ Export</button>
          <label className="btn-ghost">
            ⬆ Import
            <input type="file" accept=".json" onChange={importJSON} hidden />
          </label>
        </div>
      </header>

      <div className={`timer-card${running ? ' running' : ''}`}>
        <div className="timer-task">
          {activeTask ? activeTask.name : <span className="placeholder">Selecciona una tarea</span>}
        </div>
        <div className="timer-display">{formatTime(elapsed)}</div>
        <div className="timer-controls">
          {!running
            ? <button className="btn-primary" onClick={startTimer} disabled={!activeTaskId}>▶ Iniciar</button>
            : <button className="btn-danger" onClick={() => stopTimer(true)}>■ Detener</button>
          }
        </div>
      </div>

      <div className="tabs">
        <button className={`tab${tab === 'tasks' ? ' active' : ''}`} onClick={() => setTab('tasks')}>
          Tareas ({data.tasks.length})
        </button>
        <button className={`tab${tab === 'history' ? ' active' : ''}`} onClick={() => setTab('history')}>
          Historial ({data.sessions.length})
        </button>
      </div>

      {tab === 'tasks' && (
        <div className="panel">
          <div className="add-task">
            <input
              type="text"
              placeholder="Nueva tarea..."
              value={newTask}
              onChange={e => setNewTask(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addTask()}
            />
            <button className="btn-primary" onClick={addTask}>+</button>
          </div>
          <ul className="task-list">
            {data.tasks.length === 0 && <li className="empty">Sin tareas. Añade una arriba.</li>}
            {data.tasks.map(task => (
              <li
                key={task.id}
                className={`task-item${activeTaskId === task.id ? ' selected' : ''}`}
                onClick={() => selectTask(task.id)}
              >
                <div className="task-info">
                  <span className="task-name">{task.name}</span>
                  <span className="task-total">{formatTime(task.totalSeconds)}</span>
                </div>
                <button className="btn-delete" onClick={e => { e.stopPropagation(); deleteTask(task.id) }}>✕</button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'history' && (
        <div className="panel">
          {data.sessions.length === 0 && <p className="empty">Sin sesiones registradas.</p>}
          <ul className="session-list">
            {data.sessions.map(s => (
              <li key={s.id} className="session-item">
                <div className="session-info">
                  <span className="session-name">{s.taskName}</span>
                  <span className="session-duration">{formatTime(s.seconds)}</span>
                </div>
                <span className="session-date">{formatDate(s.startedAt)}</span>
                <button className="btn-delete" onClick={() => deleteSession(s.id)}>✕</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
