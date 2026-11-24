import { Component, ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

/** Keeps a broken settings section from blanking the whole page; give it a key per section to reset on switch. */
export default class SectionErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="ss-state">
          <p className="ss-muted">Không hiển thị được mục này: {this.state.error.message}</p>
        </div>
      )
    }
    return this.props.children
  }
}
