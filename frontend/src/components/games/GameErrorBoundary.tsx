import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { message: string | null };

export default class GameErrorBoundary extends Component<Props, State> {
  state: State = { message: null };

  static getDerivedStateFromError(error: Error): State {
    return { message: error.message || "The game view crashed." };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("Snake view crashed", error, info.componentStack);
  }

  render() {
    if (this.state.message) {
      return (
        <div className="snake-hub">
          <p className="snake-hub__eyebrow">✦ SNAKE ✦</p>
          <h2>Game view failed</h2>
          <p className="snake-hub__copy">{this.state.message}</p>
          <button
            type="button"
            className="snake-game__button"
            onClick={() => this.setState({ message: null })}
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
