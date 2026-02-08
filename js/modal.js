// Card detail modal for editing title and description

import { getBoard, updateCard, LABEL_COLORS } from './board.js';

let currentModal = null;
let currentCardData = null;
let rerenderCallback = null;

/**
 * Initialize modal functionality with event delegation
 * @param {HTMLElement} boardContainer - The board container element
 * @param {Function} rerender - Callback to re-render board after modal closes
 */
export function initModal(boardContainer, rerender) {
  rerenderCallback = rerender;

  // Event delegation for card clicks
  boardContainer.addEventListener('click', (e) => {
    // Ignore clicks on delete button, add card button, or add card form
    if (e.target.closest('.card__delete') ||
        e.target.closest('.add-card-btn') ||
        e.target.closest('.add-card-form')) {
      return;
    }

    // Check if clicked on a card
    const card = e.target.closest('.card');
    if (card) {
      const column = card.closest('.column');
      const cardId = card.getAttribute('data-card-id');
      const columnId = column.getAttribute('data-column-id');
      openModal(columnId, cardId);
    }
  });
}

/**
 * Open the modal for a specific card
 * @param {string} columnId - ID of the column containing the card
 * @param {string} cardId - ID of the card to edit
 */
function openModal(columnId, cardId) {
  const boardData = getBoard();
  const column = boardData.columns.find(col => col.id === columnId);
  if (!column) return;
  const card = column.cards.find(c => c.id === cardId);
  if (!card) return;

  currentCardData = { columnId, cardId, originalTitle: card.title };

  // Build label swatches HTML
  const cardLabels = card.labels || [];
  const labelSwatchesHtml = LABEL_COLORS.map(color => {
    const isActive = cardLabels.includes(color.name);
    const activeClass = isActive ? ' modal__label-swatch--active' : '';
    return `<button class="modal__label-swatch modal__label-swatch--${color.name}${activeClass}" data-color="${color.name}"></button>`;
  }).join('');

  // Build modal DOM
  const modalHtml = `
    <div class="modal-overlay" role="dialog" aria-modal="true" aria-label="Card details">
      <div class="modal">
        <button class="modal__close" aria-label="Close">&times;</button>
        <div class="modal__body">
          <input class="modal__title" type="text" value="${escapeHtml(card.title)}" />
          <div class="modal__labels-section">
            <label class="modal__labels-label">Labels</label>
            <div class="modal__labels-picker">
              ${labelSwatchesHtml}
            </div>
          </div>
          <label class="modal__desc-label">Description</label>
          <textarea class="modal__desc" placeholder="Add a more detailed description...">${escapeHtml(card.description)}</textarea>
        </div>
      </div>
    </div>
  `;

  const modalElement = document.createElement('div');
  modalElement.innerHTML = modalHtml;
  currentModal = modalElement.firstElementChild;
  document.body.appendChild(currentModal);

  // Wire up event listeners
  setupModalEvents();

  // Focus the title input
  const titleInput = currentModal.querySelector('.modal__title');
  titleInput.focus();
  titleInput.select();
}

/**
 * Set up modal event listeners
 */
function setupModalEvents() {
  const overlay = currentModal;
  const closeBtn = currentModal.querySelector('.modal__close');
  const titleInput = currentModal.querySelector('.modal__title');
  const descTextarea = currentModal.querySelector('.modal__desc');
  const labelSwatches = currentModal.querySelectorAll('.modal__label-swatch');

  // Close button click
  closeBtn.addEventListener('click', () => closeModal());

  // Backdrop click (only if clicking the overlay itself, not the modal content)
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      closeModal();
    }
  });

  // Escape key closes modal
  const escapeHandler = (e) => {
    if (e.key === 'Escape') {
      closeModal();
    }
  };
  document.addEventListener('keydown', escapeHandler);
  currentModal._escapeHandler = escapeHandler;

  // Title input handlers
  titleInput.addEventListener('blur', () => saveTitleChange(titleInput));
  titleInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveTitleChange(titleInput);
      titleInput.blur();
    }
  });

  // Description textarea handler
  descTextarea.addEventListener('blur', () => saveDescriptionChange(descTextarea));

  // Label swatch click handlers
  labelSwatches.forEach(swatch => {
    swatch.addEventListener('click', (e) => {
      e.preventDefault();
      toggleLabel(swatch);
    });
  });

  // Focus trap for keyboard navigation
  setupFocusTrap(closeBtn, titleInput, descTextarea);
}

/**
 * Save title changes
 * @param {HTMLInputElement} titleInput - The title input element
 */
function saveTitleChange(titleInput) {
  const newTitle = titleInput.value.trim();

  // Prevent blank titles - revert to original if empty
  if (!newTitle) {
    titleInput.value = currentCardData.originalTitle;
    return;
  }

  if (newTitle !== currentCardData.originalTitle) {
    updateCard(currentCardData.columnId, currentCardData.cardId, { title: newTitle });
    currentCardData.originalTitle = newTitle;
  }
}

/**
 * Save description changes
 * @param {HTMLTextAreaElement} descTextarea - The description textarea element
 */
function saveDescriptionChange(descTextarea) {
  const newDescription = descTextarea.value;
  updateCard(currentCardData.columnId, currentCardData.cardId, { description: newDescription });
}

/**
 * Toggle a label on the current card
 * @param {HTMLButtonElement} swatch - The label swatch button element
 */
function toggleLabel(swatch) {
  const color = swatch.getAttribute('data-color');
  const boardData = getBoard();
  const column = boardData.columns.find(col => col.id === currentCardData.columnId);
  if (!column) return;
  const card = column.cards.find(c => c.id === currentCardData.cardId);
  if (!card) return;

  const currentLabels = card.labels || [];
  const colorIndex = currentLabels.indexOf(color);

  let newLabels;
  if (colorIndex >= 0) {
    // Remove label
    newLabels = currentLabels.filter(c => c !== color);
    swatch.classList.remove('modal__label-swatch--active');
  } else {
    // Add label
    newLabels = [...currentLabels, color];
    swatch.classList.add('modal__label-swatch--active');
  }

  updateCard(currentCardData.columnId, currentCardData.cardId, { labels: newLabels });
}

/**
 * Set up focus trap for keyboard navigation
 * @param {HTMLElement} closeBtn - Close button
 * @param {HTMLElement} titleInput - Title input
 * @param {HTMLElement} descTextarea - Description textarea
 */
function setupFocusTrap(closeBtn, titleInput, descTextarea) {
  const focusableElements = [closeBtn, titleInput, descTextarea];

  currentModal.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;

    const currentIndex = focusableElements.indexOf(document.activeElement);
    if (currentIndex === -1) return;

    e.preventDefault();

    let nextIndex;
    if (e.shiftKey) {
      // Shift+Tab: move backwards
      nextIndex = currentIndex === 0 ? focusableElements.length - 1 : currentIndex - 1;
    } else {
      // Tab: move forwards
      nextIndex = currentIndex === focusableElements.length - 1 ? 0 : currentIndex + 1;
    }

    focusableElements[nextIndex].focus();
  });
}

/**
 * Close the modal and re-render the board
 */
function closeModal() {
  if (!currentModal) return;

  // Remove escape key listener
  if (currentModal._escapeHandler) {
    document.removeEventListener('keydown', currentModal._escapeHandler);
  }

  // Remove modal from DOM
  currentModal.remove();
  currentModal = null;
  currentCardData = null;

  // Re-render board to show updated data
  const boardData = getBoard();
  rerenderCallback(boardData);
}

/**
 * Escape HTML to prevent XSS
 * @param {string} str - String to escape
 * @returns {string} Escaped string
 */
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
