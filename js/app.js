// Main entry point for the Kanban Board application

import { getBoard, saveBoard, addCard, deleteCard, addColumn, deleteColumn } from './board.js';
import { renderBoard, renderHeader } from './render.js';
import { initDragDrop } from './dragdrop.js';
import { initModal } from './modal.js';

/**
 * Initialize the application
 */
function init() {
  const boardContainer = document.getElementById('board');
  const headerContainer = document.getElementById('header');
  const boardData = getBoard();

  // Render header and board
  renderHeader(boardData, headerContainer);
  renderBoard(boardData, boardContainer);

  // Initialize drag-and-drop with re-render callback
  initDragDrop(boardContainer, (newBoardData) => {
    renderBoard(newBoardData, boardContainer);
  });

  // Initialize add/delete card handlers
  initCardHandlers(boardContainer);

  // Initialize column management handlers
  initColumnHandlers(boardContainer);

  // Initialize modal for card editing
  initModal(boardContainer, (boardData) => {
    renderBoard(boardData, boardContainer);
  });

  // Initialize header handlers (board title rename)
  initHeaderHandlers(headerContainer);
}

/**
 * Initialize card add/delete event handlers
 * @param {HTMLElement} boardContainer - The board container element
 */
function initCardHandlers(boardContainer) {
  // Event delegation for all card interactions
  boardContainer.addEventListener('click', (e) => {
    // Handle delete card
    const deleteBtn = e.target.closest('.card__delete');
    if (deleteBtn) {
      const card = deleteBtn.closest('.card');
      const column = card.closest('.column');
      const cardId = card.getAttribute('data-card-id');
      const columnId = column.getAttribute('data-column-id');
      const updatedBoard = deleteCard(columnId, cardId);
      renderBoard(updatedBoard, boardContainer);
      return;
    }

    // Handle show add card form
    const addBtn = e.target.closest('.add-card-btn');
    if (addBtn) {
      showAddCardForm(addBtn);
      return;
    }

    // Handle submit new card
    const submitBtn = e.target.closest('.add-card-submit');
    if (submitBtn) {
      const form = submitBtn.closest('.add-card-form');
      const textarea = form.querySelector('.add-card-input');
      const column = form.closest('.column');
      const columnId = column.getAttribute('data-column-id');
      const title = textarea.value.trim();
      if (title) {
        const updatedBoard = addCard(columnId, title);
        renderBoard(updatedBoard, boardContainer);
      }
      return;
    }

    // Handle cancel add card
    const cancelBtn = e.target.closest('.add-card-cancel');
    if (cancelBtn) {
      const form = cancelBtn.closest('.add-card-form');
      hideAddCardForm(form);
      return;
    }
  });

  // Handle keyboard events for add card form
  boardContainer.addEventListener('keydown', (e) => {
    const textarea = e.target.closest('.add-card-input');
    if (!textarea) return;

    // Submit on Enter (without Shift)
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const form = textarea.closest('.add-card-form');
      const column = form.closest('.column');
      const columnId = column.getAttribute('data-column-id');
      const title = textarea.value.trim();
      if (title) {
        const updatedBoard = addCard(columnId, title);
        renderBoard(updatedBoard, boardContainer);
      }
      return;
    }

    // Cancel on Escape
    if (e.key === 'Escape') {
      const form = textarea.closest('.add-card-form');
      hideAddCardForm(form);
      return;
    }
  });
}

/**
 * Show the add card form in place of the "Add a card" button
 * @param {HTMLElement} addBtn - The "Add a card" button element
 */
function showAddCardForm(addBtn) {
  const formHtml = `
    <div class="add-card-form">
      <textarea class="add-card-input" placeholder="Enter a title for this card..."></textarea>
      <div class="add-card-actions">
        <button class="add-card-submit">Add Card</button>
        <button class="add-card-cancel">&times;</button>
      </div>
    </div>
  `;
  addBtn.insertAdjacentHTML('afterend', formHtml);
  addBtn.style.display = 'none';

  // Focus the textarea
  const textarea = addBtn.nextElementSibling.querySelector('.add-card-input');
  textarea.focus();
}

/**
 * Hide the add card form and restore the "Add a card" button
 * @param {HTMLElement} form - The add card form element
 */
function hideAddCardForm(form) {
  const column = form.closest('.column');
  const addBtn = column.querySelector('.add-card-btn');
  form.remove();
  addBtn.style.display = '';
}

/**
 * Initialize column management event handlers
 * @param {HTMLElement} boardContainer - The board container element
 */
function initColumnHandlers(boardContainer) {
  // Event delegation for all column interactions
  boardContainer.addEventListener('click', (e) => {
    // Handle delete column
    const deleteBtn = e.target.closest('.column__delete');
    if (deleteBtn) {
      const column = deleteBtn.closest('.column');
      const columnId = column.getAttribute('data-column-id');
      const columnTitle = column.querySelector('.column__title').textContent;
      const confirmDelete = confirm(`Delete "${columnTitle}" and all its cards?`);
      if (confirmDelete) {
        const updatedBoard = deleteColumn(columnId);
        renderBoard(updatedBoard, boardContainer);
      }
      return;
    }

    // Handle column title click (start rename)
    const columnTitle = e.target.closest('.column__title');
    if (columnTitle && !columnTitle.classList.contains('column__title-editing')) {
      startColumnRename(columnTitle);
      return;
    }

    // Handle "Add another list" button click
    const addColumnBtn = e.target.closest('.add-column__btn');
    if (addColumnBtn) {
      showAddColumnForm(addColumnBtn);
      return;
    }

    // Handle submit new column
    const submitBtn = e.target.closest('.add-column__submit');
    if (submitBtn) {
      const form = submitBtn.closest('.add-column__form');
      const input = form.querySelector('.add-column__input');
      const title = input.value.trim();
      if (title) {
        const updatedBoard = addColumn(title);
        renderBoard(updatedBoard, boardContainer);
      }
      return;
    }

    // Handle cancel add column
    const cancelBtn = e.target.closest('.add-column__cancel');
    if (cancelBtn) {
      const form = cancelBtn.closest('.add-column__form');
      hideAddColumnForm(form);
      return;
    }
  });

  // Handle keyboard events for column rename and add column form
  boardContainer.addEventListener('keydown', (e) => {
    // Handle column rename input
    const renameInput = e.target.closest('.column__title-input');
    if (renameInput) {
      if (e.key === 'Enter') {
        e.preventDefault();
        saveColumnRename(renameInput);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        cancelColumnRename(renameInput);
        return;
      }
    }

    // Handle add column input
    const addInput = e.target.closest('.add-column__input');
    if (addInput) {
      if (e.key === 'Enter') {
        e.preventDefault();
        const title = addInput.value.trim();
        if (title) {
          const updatedBoard = addColumn(title);
          renderBoard(updatedBoard, boardContainer);
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        const form = addInput.closest('.add-column__form');
        hideAddColumnForm(form);
        return;
      }
    }
  });

  // Handle blur for column rename input
  boardContainer.addEventListener('blur', (e) => {
    const renameInput = e.target.closest('.column__title-input');
    if (renameInput) {
      saveColumnRename(renameInput);
    }
  }, true);
}

/**
 * Start column rename by replacing h2 with input
 * @param {HTMLElement} titleEl - The column title h2 element
 */
function startColumnRename(titleEl) {
  const currentTitle = titleEl.textContent;
  titleEl.classList.add('column__title-editing');

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'column__title-input';
  input.value = currentTitle;
  input.setAttribute('data-original-title', currentTitle);

  titleEl.replaceWith(input);
  input.focus();
  input.select();
}

/**
 * Save column rename and replace input with h2
 * @param {HTMLElement} inputEl - The column title input element
 */
function saveColumnRename(inputEl) {
  // Guard: check if element is still in DOM (prevent double-call from Enter + blur)
  if (!inputEl.parentNode) {
    return;
  }

  // Guard: check if cancelled by Escape key
  if (inputEl.getAttribute('data-cancelled') === 'true') {
    return;
  }

  const newTitle = inputEl.value.trim();
  if (!newTitle) {
    cancelColumnRename(inputEl);
    return;
  }

  const column = inputEl.closest('.column');
  const columnId = column.getAttribute('data-column-id');

  // Mutate column title directly and save
  const boardData = getBoard();
  const columnData = boardData.columns.find(col => col.id === columnId);
  if (columnData) {
    columnData.title = newTitle;
    saveBoard(boardData);
  }

  // Replace input with h2
  const titleEl = document.createElement('h2');
  titleEl.className = 'column__title';
  titleEl.textContent = newTitle;
  inputEl.replaceWith(titleEl);
}

/**
 * Cancel column rename and replace input with h2 showing original title
 * @param {HTMLElement} inputEl - The column title input element
 */
function cancelColumnRename(inputEl) {
  // Guard: check if element is still in DOM (prevent double-call from Escape + blur)
  if (!inputEl.parentNode) {
    return;
  }

  const originalTitle = inputEl.getAttribute('data-original-title');

  // Set cancelled flag BEFORE replacing to prevent blur from saving
  inputEl.setAttribute('data-cancelled', 'true');

  const titleEl = document.createElement('h2');
  titleEl.className = 'column__title';
  titleEl.textContent = originalTitle;
  inputEl.replaceWith(titleEl);
}

/**
 * Show the add column form in place of the "Add another list" button
 * @param {HTMLElement} addBtn - The "Add another list" button element
 */
function showAddColumnForm(addBtn) {
  const formHtml = `
    <div class="add-column__form">
      <input class="add-column__input" type="text" placeholder="Enter list title...">
      <div class="add-column__actions">
        <button class="add-column__submit">Add List</button>
        <button class="add-column__cancel">&times;</button>
      </div>
    </div>
  `;
  addBtn.insertAdjacentHTML('afterend', formHtml);
  addBtn.style.display = 'none';

  // Focus the input
  const input = addBtn.nextElementSibling.querySelector('.add-column__input');
  input.focus();
}

/**
 * Hide the add column form and restore the "Add another list" button
 * @param {HTMLElement} form - The add column form element
 */
function hideAddColumnForm(form) {
  const addColumn = form.closest('.add-column');
  const addBtn = addColumn.querySelector('.add-column__btn');
  form.remove();
  addBtn.style.display = '';
}

/**
 * Initialize header event handlers for board title editing
 * @param {HTMLElement} headerContainer - The header container element
 */
function initHeaderHandlers(headerContainer) {
  // Event delegation for header interactions
  headerContainer.addEventListener('click', (e) => {
    // Handle board title click (start rename)
    const boardTitle = e.target.closest('.header__title');
    if (boardTitle) {
      startBoardRename(boardTitle);
      return;
    }
  });

  // Handle keyboard events for board title rename
  headerContainer.addEventListener('keydown', (e) => {
    const renameInput = e.target.closest('.header__title-input');
    if (renameInput) {
      if (e.key === 'Enter') {
        e.preventDefault();
        saveBoardRename(renameInput);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        cancelBoardRename(renameInput);
        return;
      }
    }
  });

  // Handle blur for board title rename input
  headerContainer.addEventListener('blur', (e) => {
    const renameInput = e.target.closest('.header__title-input');
    if (renameInput) {
      saveBoardRename(renameInput);
    }
  }, true);
}

/**
 * Start board title rename by replacing h1 with input
 * @param {HTMLElement} titleEl - The board title h1 element
 */
function startBoardRename(titleEl) {
  const currentTitle = titleEl.textContent;

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'header__title-input';
  input.value = currentTitle;
  input.setAttribute('data-original-title', currentTitle);

  titleEl.replaceWith(input);
  input.focus();
  input.select();
}

/**
 * Save board title rename and replace input with h1
 * @param {HTMLElement} inputEl - The board title input element
 */
function saveBoardRename(inputEl) {
  // Guard: check if element is still in DOM (prevent double-call from Enter + blur)
  if (!inputEl.parentNode) {
    return;
  }

  // Guard: check if cancelled by Escape key
  if (inputEl.getAttribute('data-cancelled') === 'true') {
    return;
  }

  const newTitle = inputEl.value.trim();

  if (!newTitle) {
    cancelBoardRename(inputEl);
    return;
  }

  // Mutate board name directly and save
  const boardData = getBoard();
  boardData.name = newTitle;
  saveBoard(boardData);

  // Replace input with h1
  const titleEl = document.createElement('h1');
  titleEl.className = 'header__title';
  titleEl.textContent = newTitle;
  inputEl.replaceWith(titleEl);
}

/**
 * Cancel board title rename and replace input with h1 showing original title
 * @param {HTMLElement} inputEl - The board title input element
 */
function cancelBoardRename(inputEl) {
  // Guard: check if element is still in DOM (prevent double-call from Escape + blur)
  if (!inputEl.parentNode) {
    return;
  }

  const originalTitle = inputEl.getAttribute('data-original-title');

  // Set cancelled flag BEFORE replacing to prevent blur from saving
  inputEl.setAttribute('data-cancelled', 'true');

  const titleEl = document.createElement('h1');
  titleEl.className = 'header__title';
  titleEl.textContent = originalTitle;
  inputEl.replaceWith(titleEl);
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', init);
