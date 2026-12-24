import { useNavigate } from 'react-router-dom'
import Footer from '../components/Footer'
import FunctionForm from '../components/FunctionForm'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'

export default function NewFunction() {
  const { token } = useAuth()
  const navigate = useNavigate()

  const create = async (data) => {
    const { occasion } = await api('/occasions', { method: 'POST', body: data, token })
    navigate(`/functions/${occasion.id}`)
  }

  return (
    <>
      <section className="min-h-[70vh] bg-cream px-4 pb-16 pt-16">
        <div className="mx-auto max-w-xl rounded-3xl bg-white p-8 gold-border">
          <h1 className="font-display text-3xl text-maroon">New function</h1>
          <p className="mb-6 mt-1 text-sm text-gray-600">Tell us the basics. You can change them later.</p>
          <FunctionForm submitLabel="Create function" onSubmit={create} />
        </div>
      </section>
      <Footer />
    </>
  )
}