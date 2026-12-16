import { Component, type ErrorInfo, type ReactNode } from 'react';

interface WebGLErrorBoundaryProps {
  /** Called once when the 3D subtree fails (WebGL context, shader, runtime or lazy-chunk error). */
  onError: () => void;
  children: ReactNode;
}

interface WebGLErrorBoundaryState {
  failed: boolean;
}

/**
 * Guards the lazy 3D attic. R3F re-throws errors from inside <Canvas> (e.g. "Error creating WebGL
 * context") into the parent React tree, so they land here together with a failed chunk import.
 * Renders nothing once failed; the parent switches to Classic Mode through `onError`.
 */
export class WebGLErrorBoundary extends Component<WebGLErrorBoundaryProps, WebGLErrorBoundaryState> {
  state: WebGLErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): WebGLErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.warn('[attic] 3D scene failed, switching to Classic Mode:', error, info.componentStack);
    this.props.onError();
  }

  render(): ReactNode {
    return this.state.failed ? null : this.props.children;
  }
}
