import { render } from 'preact';
import { html } from './html.js';
import App from './App.js';

const rootEl = document.getElementById('root');
if (rootEl) {
  render(html`<${App} />`, rootEl);
}
