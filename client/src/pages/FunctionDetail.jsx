import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Footer from '../components/Footer'
import FunctionForm from '../components/FunctionForm'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'
import { formatDate, typeOf } from '../data/occasionTypes'

export default function FunctionDetail() {
  const { id } = useParams()
  const { token } = useAuth()
  const navigate = useNavigate()
  const [occasion, setOccasion] = useState(null)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    let cancelled = false
    api(`/occasions/${id}`, { token })
      .then((d) => !cancelled && setOccasion(d.occasion))
      .catch((e) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [id, token])

  const save = async (data) => {
    const d = await api(`/occasions/${id}`, { method: 'PATCH', body: data, token })
    setOccasion(d.occasion)
    setEditing(false)
  }

  const remove = async () => {
    try {
      await api(`/occasions/${id}`, { method: 'DELETE', token })
      navigate('/dashboard', { replace: true })
    } catch (e) {
      setError(e.message)
    }
  }

  const t = occasion && typeOf(occasion.type)

  return (
    <>
      <section className="min-h-[70vh] bg-cream px-4 pb-16 pt-16">
        <div className="mx-auto max-w-3xl">
          <Link to="/dashboard" className="text-sm text-maroon underline">
            ← All functions
          </Link>

          {error && <p className="mt-4 text-red-600">{error}</p>}
          {!occasion && !error && <p className="mt-4 text-maroon">Loading...</p>}

          {occasion && (
            <div className="mt-4 rounded-3xl bg-white p-8 gold-border">
              {editing ? (
                <>
                  <h1 className="mb-6 font-display text-3xl text-maroon">Edit function</h1>
                  <FunctionForm
                    initial={occasion}
                    submitLabel="Save changes"
                    onSubmit={save}
                    onCancel={() => setEditing(false)}
                  />
                </>
              ) : (
                <>
                  <div className="font-tamil text-gold">{t.ta}</div>
                  <h1 className="font-display text-3xl text-maroon">
                    {t.emoji} {occasion.title}
                  </h1>
                  <dl className="mt-4 grid gap-3 text-sm text-gray-700 sm:grid-cols-2">
                    <div>
                      <dt className="text-gray-500">Type</dt>
                      <dd>{t.label}</dd>
                    </div>
                    <div>
                      <dt className="text-gray-500">Date</dt>
                      <dd>{formatDate(occasion.date)}</dd>
                    </div>
                    <div>
                      <dt className="text-gray-500">City</dt>
                      <dd>{occasion.city}</dd>
                    </div>
                    <div>
                      <dt className="text-gray-500">Expected guests</dt>
                      <dd>{occasion.expectedGuests}</dd>
                    </div>
                  </dl>

                  <p className="mt-6 rounded-xl bg-gold/10 p-4 text-sm text-gray-700">
                    The plan, vendor requests, guests and tasks for this function will appear here as we build them.
                  </p>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setEditing(true)}
                      className="rounded-full bg-maroon px-6 py-2.5 text-gold"
                    >
                      Edit
                    </button>
                    {confirming ? (
                      <>
                        <button
                          type="button"
                          onClick={remove}
                          className="rounded-full bg-red-600 px-6 py-2.5 text-white"
                        >
                          Yes, delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirming(false)}
                          className="rounded-full border border-gold px-6 py-2.5 text-maroon"
                        >
                          Keep it
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirming(true)}
                        className="rounded-full border border-red-300 px-6 py-2.5 text-red-600"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </section>
      <Footer />
    </>
  )
}