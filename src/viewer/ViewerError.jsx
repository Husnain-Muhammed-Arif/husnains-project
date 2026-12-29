import { Component } from 'react'

export default class ViewerError extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onFail?.()
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="status" role="alert">
        <p>The 3D model could not load. Check your connection, then try again.</p>
        <button type="button" className="button" onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    )
  }
}
