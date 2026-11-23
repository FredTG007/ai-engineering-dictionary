"use client";

import { Component, type ReactNode } from "react";

interface SceneErrorBoundaryProps {
  /** Shown instead of the 3D scene once it has thrown. */
  fallback: ReactNode;
  onError: () => void;
  children: ReactNode;
}

/** Catches anything the 3D scene throws (a failed chunk load, a shader that won't compile) and shows the fallback. */
export class SceneErrorBoundary extends Component<SceneErrorBoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
