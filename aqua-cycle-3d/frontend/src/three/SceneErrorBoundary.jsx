import { Component } from "react";
import CanvasFallback from "./CanvasFallback";

export default class SceneErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    // WebGL context loss or shader failure: fall back to the 2D data view.
    console.warn("3D scene failed, using fallback:", error?.message || error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <CanvasFallback
          title="3D view paused"
          message="The interactive scene could not render on this device. All stage data and simulation controls remain available below."
          compact={this.props.compact}
        />
      );
    }
    return this.props.children;
  }
}
