import { Component } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card } from './ui'

// keeps one broken page from blanking the whole app
export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.error(error)
  }

  componentDidUpdate(prev) {
    if (prev.resetKey !== this.props.resetKey && this.state.failed) this.setState({ failed: false })
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <Card className="mx-auto mt-10 max-w-lg text-center">
        <h1 className="font-display text-2xl text-maroon">Something went wrong on this page</h1>
        <p className="mt-2 text-sm text-stone-600">Your data is safe. Try again, or go back to your overview.</p>
        <div className="mt-5 flex justify-center gap-3">
          <Button onClick={() => window.location.reload()}>Reload</Button>
          <Button as={Link} to="/dashboard" variant="secondary">
            Overview
          </Button>
        </div>
      </Card>
    )
  }
}