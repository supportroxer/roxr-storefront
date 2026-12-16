import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('ROXR page failed:', error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="roxr-error-page" role="alert">
        <p className="eyebrow">ROXR · SOMETHING WENT WRONG</p>
        <h1>This page could not load.</h1>
        <p>If this just updated, clear the browser cache (Ctrl+Shift+R) and refresh. Your bag and saved items stay on this device.</p>
        <div className="form-actions">
          <button className="button button-dark" type="button" onClick={() => location.reload()}>REFRESH PAGE</button>
          <a className="button button-outline" href="/">BACK TO STORE</a>
        </div>
      </main>
    );
  }
}
