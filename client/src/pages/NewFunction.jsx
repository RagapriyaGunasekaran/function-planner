import { useNavigate } from 'react-router-dom'
import FunctionForm from '../components/FunctionForm'
import { Card, PageHeader } from '../components/ui'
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
      <PageHeader
        back={{ to: '/dashboard', label: 'Overview' }}
        title="New function"
        subtitle="Tell us the basics. You can change them later."
      />
      <Card className="max-w-xl">
        <FunctionForm submitLabel="Create function" onSubmit={create} />
      </Card>
    </>
  )
}