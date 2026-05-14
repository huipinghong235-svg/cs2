'use client'

import { useEffect, useMemo, useState } from 'react'

const STORAGE_KEY = 'react-reminder-todos'

function createStarterTodos() {
  return [
    {
      id: crypto.randomUUID(),
      title: '整理今天的优先事项',
      note: '把最重要的 3 件事放到上午处理。',
      dueAt: '',
      priority: 'high',
      done: false,
      createdAt: Date.now(),
      notified: false,
    },
    {
      id: crypto.randomUUID(),
      title: '检查项目进度',
      note: '确认依赖、阻塞点和下一步负责人。',
      dueAt: '',
      priority: 'medium',
      done: false,
      createdAt: Date.now() - 1000,
      notified: false,
    },
  ]
}

const priorityMeta = {
  high: { label: '高', tone: 'danger' },
  medium: { label: '中', tone: 'warn' },
  low: { label: '低', tone: 'calm' },
}

function getInitialTodos() {
  if (typeof localStorage === 'undefined') return createStarterTodos()

  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) : createStarterTodos()
  } catch {
    return createStarterTodos()
  }
}

function formatDateTime(value) {
  if (!value) return '未设置提醒'

  const formatter = new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })

  return formatter.format(new Date(value))
}

function getDueState(todo) {
  if (!todo.dueAt || todo.done) return 'normal'

  const now = Date.now()
  const dueTime = new Date(todo.dueAt).getTime()

  if (dueTime < now) return 'overdue'
  if (dueTime - now <= 60 * 60 * 1000) return 'soon'
  return 'normal'
}

export default function App() {
  const [todos, setTodos] = useState(getInitialTodos)
  const [form, setForm] = useState({
    title: '',
    note: '',
    dueAt: '',
    priority: 'medium',
  })
  const [filter, setFilter] = useState('active')
  const [query, setQuery] = useState('')
  const [notificationStatus, setNotificationStatus] = useState(
    typeof Notification === 'undefined' ? 'unavailable' : Notification.permission,
  )

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos))
  }, [todos])

  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = Date.now()

      setTodos((currentTodos) =>
        currentTodos.map((todo) => {
          if (!todo.dueAt || todo.done || todo.notified) return todo

          const isDue = new Date(todo.dueAt).getTime() <= now
          if (!isDue) return todo

          if (Notification.permission === 'granted') {
            new Notification('待办提醒', {
              body: todo.title,
            })
          }

          return { ...todo, notified: true }
        }),
      )
    }, 15000)

    return () => window.clearInterval(interval)
  }, [])

  const stats = useMemo(() => {
    const active = todos.filter((todo) => !todo.done)
    const overdue = active.filter((todo) => getDueState(todo) === 'overdue')
    const done = todos.length - active.length

    return {
      total: todos.length,
      active: active.length,
      overdue: overdue.length,
      done,
    }
  }, [todos])

  const filteredTodos = useMemo(() => {
    return todos
      .filter((todo) => {
        if (filter === 'active') return !todo.done
        if (filter === 'done') return todo.done
        if (filter === 'overdue') return getDueState(todo) === 'overdue'
        return true
      })
      .filter((todo) => {
        const text = `${todo.title} ${todo.note}`.toLowerCase()
        return text.includes(query.trim().toLowerCase())
      })
      .sort((a, b) => {
        if (a.done !== b.done) return Number(a.done) - Number(b.done)
        if (!a.dueAt && !b.dueAt) return b.createdAt - a.createdAt
        if (!a.dueAt) return 1
        if (!b.dueAt) return -1
        return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime()
      })
  }, [filter, query, todos])

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function addTodo(event) {
    event.preventDefault()
    const title = form.title.trim()

    if (!title) return

    setTodos((currentTodos) => [
      {
        id: crypto.randomUUID(),
        title,
        note: form.note.trim(),
        dueAt: form.dueAt,
        priority: form.priority,
        done: false,
        createdAt: Date.now(),
        notified: false,
      },
      ...currentTodos,
    ])

    setForm({
      title: '',
      note: '',
      dueAt: '',
      priority: 'medium',
    })
  }

  async function requestNotification() {
    if (typeof Notification === 'undefined') return

    const permission = await Notification.requestPermission()
    setNotificationStatus(permission)
  }

  function toggleDone(id) {
    setTodos((currentTodos) =>
      currentTodos.map((todo) =>
        todo.id === id ? { ...todo, done: !todo.done } : todo,
      ),
    )
  }

  function removeTodo(id) {
    setTodos((currentTodos) => currentTodos.filter((todo) => todo.id !== id))
  }

  function clearDone() {
    setTodos((currentTodos) => currentTodos.filter((todo) => !todo.done))
  }

  return (
    <main className="app-shell">
      <section className="command-panel">
        <div className="brand-block">
          <span className="kicker">Reminder Desk</span>
          <h1>Todo Reminder Tool</h1>
          <p>
            把任务、时间和轻重缓急放在同一个视图里，浏览器打开就能继续今天的节奏。
          </p>
        </div>

        <div className="stat-grid" aria-label="任务统计">
          <article>
            <span>{stats.active}</span>
            <p>进行中</p>
          </article>
          <article>
            <span>{stats.overdue}</span>
            <p>已逾期</p>
          </article>
          <article>
            <span>{stats.done}</span>
            <p>已完成</p>
          </article>
        </div>

        <form className="todo-form" onSubmit={addTodo}>
          <label>
            <span>任务名称</span>
            <input
              value={form.title}
              onChange={(event) => updateForm('title', event.target.value)}
              placeholder="例如：18:00 前提交日报"
            />
          </label>

          <label>
            <span>备注</span>
            <textarea
              value={form.note}
              onChange={(event) => updateForm('note', event.target.value)}
              placeholder="可写地点、背景或下一步动作"
              rows="3"
            />
          </label>

          <div className="form-row">
            <label>
              <span>提醒时间</span>
              <input
                type="datetime-local"
                value={form.dueAt}
                onChange={(event) => updateForm('dueAt', event.target.value)}
              />
            </label>

            <label>
              <span>优先级</span>
              <select
                value={form.priority}
                onChange={(event) => updateForm('priority', event.target.value)}
              >
                <option value="high">高优先级</option>
                <option value="medium">中优先级</option>
                <option value="low">低优先级</option>
              </select>
            </label>
          </div>

          <button className="primary-action" type="submit">
            添加任务
          </button>
        </form>
      </section>

      <section className="task-board">
        <div className="toolbar">
          <div>
            <span className="kicker">Today Board</span>
            <h2>任务清单</h2>
          </div>

          <button
            className="ghost-button"
            type="button"
            onClick={requestNotification}
            disabled={notificationStatus === 'granted' || notificationStatus === 'unavailable'}
          >
            {notificationStatus === 'granted' ? '提醒已开启' : '开启浏览器提醒'}
          </button>
        </div>

        <div className="controls">
          <input
            className="search-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索任务或备注"
          />

          <div className="segmented" aria-label="筛选任务">
            {[
              ['active', '待处理'],
              ['overdue', '逾期'],
              ['done', '完成'],
              ['all', '全部'],
            ].map(([value, label]) => (
              <button
                className={filter === value ? 'selected' : ''}
                key={value}
                type="button"
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="task-list">
          {filteredTodos.length === 0 ? (
            <div className="empty-state">
              <strong>这里暂时很清爽</strong>
              <p>换个筛选条件，或者添加一条新的待办。</p>
            </div>
          ) : (
            filteredTodos.map((todo) => {
              const dueState = getDueState(todo)
              const priority = priorityMeta[todo.priority]

              return (
                <article className={`task-card ${todo.done ? 'is-done' : ''}`} key={todo.id}>
                  <button
                    className="check-button"
                    type="button"
                    aria-label={todo.done ? '标记为未完成' : '标记为完成'}
                    onClick={() => toggleDone(todo.id)}
                  >
                    {todo.done ? '✓' : ''}
                  </button>

                  <div className="task-content">
                    <div className="task-head">
                      <h3>{todo.title}</h3>
                      <span className={`priority-pill ${priority.tone}`}>
                        {priority.label}
                      </span>
                    </div>

                    {todo.note ? <p>{todo.note}</p> : null}

                    <div className="task-meta">
                      <span className={dueState}>{formatDateTime(todo.dueAt)}</span>
                      {dueState === 'overdue' ? <b>已逾期</b> : null}
                      {dueState === 'soon' ? <b>即将到期</b> : null}
                    </div>
                  </div>

                  <button
                    className="delete-button"
                    type="button"
                    aria-label="删除任务"
                    onClick={() => removeTodo(todo.id)}
                  >
                    ×
                  </button>
                </article>
              )
            })
          )}
        </div>

        <footer className="board-footer">
          <span>共 {stats.total} 条任务，数据保存在本地浏览器。</span>
          <button type="button" onClick={clearDone} disabled={stats.done === 0}>
            清理已完成
          </button>
        </footer>
      </section>
    </main>
  )
}
