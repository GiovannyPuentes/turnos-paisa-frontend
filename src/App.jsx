import { useEffect, useMemo, useState } from 'react'

const STATUS_OPTIONS = ['reservado', 'en espera', 'atendido', 'cancelado']
const STORAGE_KEY = 'turnos_mi_tierrita_24_7'

const PERSON_CODE_PREFIX = 'CLI'
const CATEGORY_CODE_PREFIX = 'CAT'
const TURN_CODE_PREFIX = 'T'

const initialState = {
  persons: [
    {
      id: 'p1',
      codigo_persona: 'CLI-001',
      nombre: 'Camila Rodríguez',
      correo: 'camila@gmail.com',
      numero_documento: '1032456789',
    },
    {
      id: 'p2',
      codigo_persona: 'CLI-002',
      nombre: 'Julián Torres',
      correo: 'julian@gmail.com',
      numero_documento: '1004765321',
    },
  ],
  categories: [
    {
      id: 'c1',
      codigo_categoria: 'CAT-001',
      nombre: 'Caja rápida',
      descripcion: 'Atención para compras simples y pagos rápidos.',
    },
    {
      id: 'c2',
      codigo_categoria: 'CAT-002',
      nombre: 'Pedidos especiales',
      descripcion: 'Solicitud de productos específicos o encargos.',
    },
    {
      id: 'c3',
      codigo_categoria: 'CAT-003',
      nombre: 'Domicilios',
      descripcion: 'Gestión de entregas a domicilio en el sector.',
    },
  ],
  turns: [
    { id: 't1', numero_turno: 'T-001', persona_id: 'p1', categoria_turno_id: 'c1', estado: 'en espera' },
    { id: 't2', numero_turno: 'T-002', persona_id: 'p2', categoria_turno_id: 'c3', estado: 'reservado' },
  ],
}

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function formatCode(prefix, value) {
  return `${prefix}-${String(value).padStart(3, '0')}`
}

function nextSequentialCode(items, codeKey, prefix) {
  const highest = items.reduce((max, item) => {
    const match = String(item?.[codeKey] || '').match(new RegExp(`^${prefix}-(\\d+)$`))
    const current = match ? Number(match[1]) : 0
    return Math.max(max, current)
  }, 0)
  return formatCode(prefix, highest + 1)
}

function hydrateCollection(collection, codeKey, prefix) {
  if (!Array.isArray(collection)) return []
  return collection.map((item, index) => {
    if (item?.[codeKey]) return item
    return {
      ...item,
      [codeKey]: formatCode(prefix, index + 1),
    }
  })
}

function safeLoad() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return initialState
    const parsed = JSON.parse(raw)

    const persons = hydrateCollection(parsed.persons, 'codigo_persona', PERSON_CODE_PREFIX)
    const categories = hydrateCollection(parsed.categories, 'codigo_categoria', CATEGORY_CODE_PREFIX)
    const turns = hydrateCollection(parsed.turns, 'numero_turno', TURN_CODE_PREFIX)

    return { persons, categories, turns }
  } catch {
    return initialState
  }
}

export default function App() {
  const [persons, setPersons] = useState([])
  const [categories, setCategories] = useState([])
  const [turns, setTurns] = useState([])

  const [personForm, setPersonForm] = useState({ nombre: '', correo: '', numero_documento: '' })
  const [categoryForm, setCategoryForm] = useState({ nombre: '', descripcion: '' })
  const [turnForm, setTurnForm] = useState({ persona_id: '', categoria_turno_id: '', estado: 'reservado' })

  useEffect(() => {
    const data = safeLoad()
    setPersons(data.persons)
    setCategories(data.categories)
    setTurns(data.turns)
  }, [])

  useEffect(() => {
    if (!persons.length && !categories.length && !turns.length) return
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ persons, categories, turns }))
  }, [persons, categories, turns])

  useEffect(() => {
    if (!turnForm.persona_id && persons[0]) {
      setTurnForm((prev) => ({ ...prev, persona_id: persons[0].id }))
    }
    if (!turnForm.categoria_turno_id && categories[0]) {
      setTurnForm((prev) => ({ ...prev, categoria_turno_id: categories[0].id }))
    }
  }, [persons, categories, turnForm.persona_id, turnForm.categoria_turno_id])

  const stats = useMemo(() => {
    const counts = STATUS_OPTIONS.reduce((acc, status) => {
      acc[status] = turns.filter((t) => t.estado === status).length
      return acc
    }, {})
    return { totalPersons: persons.length, totalCategories: categories.length, totalTurns: turns.length, ...counts }
  }, [persons, categories, turns])

  const handlePersonSubmit = (e) => {
    e.preventDefault()
    if (!personForm.nombre.trim() || !personForm.correo.trim() || !personForm.numero_documento.trim()) return

    const newPerson = {
      id: uid('p'),
      codigo_persona: nextSequentialCode(persons, 'codigo_persona', PERSON_CODE_PREFIX),
      ...personForm,
    }
    setPersons((prev) => [newPerson, ...prev])
    setPersonForm({ nombre: '', correo: '', numero_documento: '' })
  }

  const handleCategorySubmit = (e) => {
    e.preventDefault()
    if (!categoryForm.nombre.trim() || !categoryForm.descripcion.trim()) return

    const newCategory = {
      id: uid('c'),
      codigo_categoria: nextSequentialCode(categories, 'codigo_categoria', CATEGORY_CODE_PREFIX),
      ...categoryForm,
    }
    setCategories((prev) => [newCategory, ...prev])
    setCategoryForm({ nombre: '', descripcion: '' })
  }

  const handleTurnSubmit = (e) => {
    e.preventDefault()
    if (!turnForm.persona_id || !turnForm.categoria_turno_id) return

    const newTurn = {
      id: uid('t'),
      numero_turno: nextSequentialCode(turns, 'numero_turno', TURN_CODE_PREFIX),
      ...turnForm,
    }
    setTurns((prev) => [newTurn, ...prev])
    setTurnForm((prev) => ({ ...prev, estado: 'reservado' }))
  }

  const updateTurnStatus = (turnId, estado) => {
    setTurns((prev) => prev.map((turn) => (turn.id === turnId ? { ...turn, estado } : turn)))
  }

  const deleteItem = (kind, id) => {
    if (kind === 'person') {
      setPersons((prev) => prev.filter((item) => item.id !== id))
      setTurns((prev) => prev.filter((turn) => turn.persona_id !== id))
    }
    if (kind === 'category') {
      setCategories((prev) => prev.filter((item) => item.id !== id))
      setTurns((prev) => prev.filter((turn) => turn.categoria_turno_id !== id))
    }
    if (kind === 'turn') {
      setTurns((prev) => prev.filter((turn) => turn.id !== id))
    }
  }

  const clearDemo = () => {
    localStorage.removeItem(STORAGE_KEY)
    setPersons(initialState.persons)
    setCategories(initialState.categories)
    setTurns(initialState.turns)
    setPersonForm({ nombre: '', correo: '', numero_documento: '' })
    setCategoryForm({ nombre: '', descripcion: '' })
    setTurnForm({
      persona_id: initialState.persons[0]?.id || '',
      categoria_turno_id: initialState.categories[0]?.id || '',
      estado: 'reservado',
    })
  }

  return (
    <div className="app-shell">
      <header className="hero">
        <div className="hero__content">
          <span className="badge">Frontend React + Docker</span>
          <h1>Sistema de turnos para la Tienda Mi Tierrita 24/7</h1>
          <p>
            Un frontend para registrar personas, clasificar solicitudes y controlar el estado de cada turno dentro de un contenedor.
          </p>
          <div className="hero__actions">
            <button className="btn btn--primary" onClick={clearDemo}>Restaurar datos de ejemplo</button>
            <span className="hero__note">Listado persistente en localStorage para demostrar el flujo de trabajo.</span>
          </div>
        </div>

        <div className="hero__stats">
          <StatCard label="Personas" value={stats.totalPersons} />
          <StatCard label="Categorías" value={stats.totalCategories} />
          <StatCard label="Turnos" value={stats.totalTurns} />
          <StatCard label="En espera" value={stats['en espera']} />
        </div>
      </header>

      <main className="grid">
        <Section title="Registrar personas" description="Captura los datos básicos del cliente que solicita atención.">
          <form className="form" onSubmit={handlePersonSubmit}>
            <input placeholder="Nombre completo" value={personForm.nombre} onChange={(e) => setPersonForm({ ...personForm, nombre: e.target.value })} />
            <input placeholder="Correo electrónico" value={personForm.correo} onChange={(e) => setPersonForm({ ...personForm, correo: e.target.value })} />
            <input placeholder="Número de documento" value={personForm.numero_documento} onChange={(e) => setPersonForm({ ...personForm, numero_documento: e.target.value })} />
            <button className="btn btn--primary" type="submit">Guardar persona</button>
          </form>
        </Section>

        <Section title="Crear categoría de turno" description="Define el tipo de servicio para organizar la atención.">
          <form className="form" onSubmit={handleCategorySubmit}>
            <input placeholder="Nombre de la categoría" value={categoryForm.nombre} onChange={(e) => setCategoryForm({ ...categoryForm, nombre: e.target.value })} />
            <textarea placeholder="Descripción" value={categoryForm.descripcion} onChange={(e) => setCategoryForm({ ...categoryForm, descripcion: e.target.value })} rows={3} />
            <button className="btn btn--primary" type="submit">Guardar categoría</button>
          </form>
        </Section>

        <Section title="Asignar turno" description="Relaciona una persona con una categoría y define el estado inicial.">
          <form className="form" onSubmit={handleTurnSubmit}>
            <select value={turnForm.persona_id} onChange={(e) => setTurnForm({ ...turnForm, persona_id: e.target.value })}>
              <option value="">Selecciona una persona</option>
              {persons.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.codigo_persona} - {person.nombre}
                </option>
              ))}
            </select>

            <select value={turnForm.categoria_turno_id} onChange={(e) => setTurnForm({ ...turnForm, categoria_turno_id: e.target.value })}>
              <option value="">Selecciona una categoría</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.codigo_categoria} - {category.nombre}
                </option>
              ))}
            </select>

            <select value={turnForm.estado} onChange={(e) => setTurnForm({ ...turnForm, estado: e.target.value })}>
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>

            <button className="btn btn--primary" type="submit">Generar turno</button>
          </form>
        </Section>

        <Section title="Personas registradas" description="Listado de clientes cargados en memoria del navegador.">
          <Table
            headers={["Código", "Nombre", "Correo", "Documento", "Acciones"]}
            emptyText="Aún no hay personas registradas."
            rows={persons.map((person) => [
              <span className="code-pill" key={`${person.id}-code`}>{person.codigo_persona}</span>,
              person.nombre,
              person.correo,
              person.numero_documento,
              <button className="btn btn--ghost" onClick={() => deleteItem('person', person.id)} key={`${person.id}-delete`}>Eliminar</button>,
            ])}
          />
        </Section>

        <Section title="Categorías creadas" description="Tipos de atención disponibles para asignar turnos.">
          <Table
            headers={["Código", "Nombre", "Descripción", "Acciones"]}
            emptyText="Aún no hay categorías creadas."
            rows={categories.map((category) => [
              <span className="code-pill" key={`${category.id}-code`}>{category.codigo_categoria}</span>,
              category.nombre,
              category.descripcion,
              <button className="btn btn--ghost" onClick={() => deleteItem('category', category.id)} key={`${category.id}-delete`}>Eliminar</button>,
            ])}
          />
        </Section>

        <Section title="Turnos" description="Control visual de la situación de cada turno.">
          <Table
            headers={["Turno", "Persona", "Categoría", "Estado", "Acciones"]}
            emptyText="Aún no hay turnos generados."
            rows={turns.map((turn) => {
              const person = persons.find((p) => p.id === turn.persona_id)
              const category = categories.find((c) => c.id === turn.categoria_turno_id)
              return [
                <span className="code-pill" key={`${turn.id}-turn`}>{turn.numero_turno}</span>,
                <div key={`${turn.id}-person`}>
                  <strong>{person?.codigo_persona || '—'}</strong>
                  <div className="muted">{person?.nombre || 'Sin persona'}</div>
                </div>,
                <div key={`${turn.id}-category`}>
                  <strong>{category?.codigo_categoria || '—'}</strong>
                  <div className="muted">{category?.nombre || 'Sin categoría'}</div>
                </div>,
                <span className={`status status--${turn.estado.replace(/\s/g, '-')}`} key={`${turn.id}-status`}>{turn.estado}</span>,
                <div className="inline-actions" key={`${turn.id}-actions`}>
                  <select value={turn.estado} onChange={(e) => updateTurnStatus(turn.id, e.target.value)}>
                    {STATUS_OPTIONS.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                  <button className="btn btn--ghost" onClick={() => deleteItem('turn', turn.id)}>Eliminar</button>
                </div>,
              ]
            })}
          />
        </Section>
      </main>
    </div>
  )
}

function StatCard({ label, value }) {
  return (
    <article className="stat-card">
      <strong>{value}</strong>
      <span>{label}</span>
    </article>
  )
}

function Section({ title, description, children }) {
  return (
    <section className="panel">
      <div className="panel__head">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </div>
      {children}
    </section>
  )
}

function Table({ headers, rows, emptyText }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {headers.map((header) => <th key={header}>{header}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.length ? rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, i) => <td key={i}>{cell}</td>)}
            </tr>
          )) : (
            <tr>
              <td className="empty" colSpan={headers.length}>{emptyText}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
