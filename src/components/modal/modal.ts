import sheet from './modal.css' with { type: 'css' };
import template from './modal.html' with { type: 'html' };
import { UpdateModalEvent } from '../modal/modal.types.ts';

export default class Modal extends HTMLElement {

  updateModal(content: string) {
    console.log(`updateModal content is => ${content}`);
    const modal = this.shadowRoot?.querySelector('dialog');
    const contentElement = modal?.querySelector('#content');

    if (!modal || !contentElement) {
      return;
    }

    contentElement.textContent = content;
    modal.showModal();
  }

  connectedCallback() {
    let shadowRoot = this.shadowRoot;

    if (!shadowRoot) {
      shadowRoot = this.attachShadow({ mode: 'open' });
      shadowRoot.appendChild(template.content.cloneNode(true));
    }

    shadowRoot.adoptedStyleSheets = [sheet];

    // setup event handlers for updating and closing the dialog
    globalThis.addEventListener(UpdateModalEvent.eventName, (event: UpdateModalEvent) => {
      this.updateModal(event.content);
    });

    const modal = shadowRoot.querySelector('dialog');

    if (modal) {
      modal.querySelector('button')?.addEventListener('click', () => {
        modal.close();
      });
    }
  }
}

customElements.define('app-modal', Modal);