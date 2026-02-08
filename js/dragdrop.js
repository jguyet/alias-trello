// Drag-and-drop functionality using HTML5 Drag and Drop API

import { getBoard, moveCard } from './board.js';

const dragEnterCounters = new Map();
let currentPlaceholder = null;
let draggedData = null;

/**
 * Initialize drag-and-drop event handlers on the board container
 * @param {HTMLElement} boardContainer - The #board element
 * @param {Function} onBoardUpdated - Callback that receives updated board data for re-rendering
 */
export function initDragDrop(boardContainer, onBoardUpdated) {
  // Use event delegation - all handlers on #board, survive re-renders

  // dragstart: Set drag data, add drag class
  boardContainer.addEventListener('dragstart', (e) => {
    const card = e.target.closest('.card');
    if (!card) return;

    const cardId = card.dataset.cardId;
    const column = card.closest('.column');
    const sourceColumnId = column.dataset.columnId;

    draggedData = { cardId, sourceColumnId };
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', JSON.stringify(draggedData));

    card.classList.add('card--dragging');
  });

  // dragend: Remove drag class, clean up
  boardContainer.addEventListener('dragend', (e) => {
    const card = e.target.closest('.card');
    if (!card) return;

    card.classList.remove('card--dragging');
    cleanupDragState();
  });

  // dragover: Prevent default to allow drop, compute insertion point with placeholder
  boardContainer.addEventListener('dragover', (e) => {
    const cardsContainer = e.target.closest('.column__cards');
    if (!cardsContainer) return;

    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';

    // Compute insertion point and show placeholder
    const afterElement = getDragAfterElement(cardsContainer, e.clientY);

    // Remove existing placeholder (especially if it's in a different column)
    if (currentPlaceholder && currentPlaceholder.parentElement !== cardsContainer) {
      currentPlaceholder.remove();
      currentPlaceholder = null;
    }

    // Remove existing placeholder
    if (currentPlaceholder) {
      currentPlaceholder.remove();
      currentPlaceholder = null;
    }

    // Create and insert new placeholder
    const placeholder = document.createElement('div');
    placeholder.className = 'card-placeholder';
    currentPlaceholder = placeholder;

    if (afterElement == null) {
      cardsContainer.appendChild(placeholder);
    } else {
      cardsContainer.insertBefore(placeholder, afterElement);
    }
  });

  // dragenter: Add drop-zone highlight class (counter pattern for bubbling)
  boardContainer.addEventListener('dragenter', (e) => {
    const cardsContainer = e.target.closest('.column__cards');
    if (!cardsContainer) return;

    const count = (dragEnterCounters.get(cardsContainer) || 0) + 1;
    dragEnterCounters.set(cardsContainer, count);
    if (count === 1) {
      cardsContainer.classList.add('column__cards--drag-over');
    }
  });

  // dragleave: Remove drop-zone highlight class (counter pattern)
  boardContainer.addEventListener('dragleave', (e) => {
    const cardsContainer = e.target.closest('.column__cards');
    if (!cardsContainer) return;

    const count = (dragEnterCounters.get(cardsContainer) || 1) - 1;
    dragEnterCounters.set(cardsContainer, Math.max(0, count));
    if (count <= 0) {
      cardsContainer.classList.remove('column__cards--drag-over');
      // Clean up placeholder if it's inside this column
      if (currentPlaceholder && cardsContainer.contains(currentPlaceholder)) {
        currentPlaceholder.remove();
        currentPlaceholder = null;
      }
    }
  });

  // drop: Execute the move/reorder, persist, re-render
  boardContainer.addEventListener('drop', (e) => {
    const cardsContainer = e.target.closest('.column__cards');
    if (!cardsContainer) return;

    e.preventDefault();

    // Get drag data
    let data;
    try {
      const transferData = e.dataTransfer.getData('text/plain');
      data = JSON.parse(transferData);
    } catch (error) {
      console.error('Failed to parse drag data:', error);
      cleanupDragState();
      return;
    }

    const { cardId, sourceColumnId } = data;
    const targetColumn = cardsContainer.closest('.column');
    const targetColumnId = targetColumn.dataset.columnId;

    // Compute target index based on placeholder position
    const targetIndex = getTargetIndex(cardsContainer);

    // Check if this is a no-op (same position)
    if (sourceColumnId === targetColumnId) {
      const boardData = getBoard();
      const column = boardData.columns.find(col => col.id === sourceColumnId);
      const currentIndex = column.cards.findIndex(card => card.id === cardId);
      // After splice-out, target shifts down by 1 if source was before target
      const effectiveTarget = currentIndex < targetIndex ? targetIndex - 1 : targetIndex;
      if (currentIndex === effectiveTarget) {
        cleanupDragState();
        return; // No-op, don't re-render
      }
    }

    // Execute the move
    const updatedBoardData = moveCard(cardId, sourceColumnId, targetColumnId, targetIndex);

    // Clean up drag state
    cleanupDragState();

    // Trigger re-render via callback
    onBoardUpdated(updatedBoardData);
  });
}

/**
 * Get the element after which the dragged card should be inserted
 * @param {HTMLElement} container - The .column__cards container
 * @param {number} y - Mouse Y position
 * @returns {HTMLElement|null} Element to insert before, or null to append
 */
function getDragAfterElement(container, y) {
  const draggableElements = [...container.querySelectorAll('.card:not(.card--dragging)')];

  return draggableElements.reduce((closest, child) => {
    const box = child.getBoundingClientRect();
    const offset = y - box.top - box.height / 2;

    if (offset < 0 && offset > closest.offset) {
      return { offset: offset, element: child };
    } else {
      return closest;
    }
  }, { offset: Number.NEGATIVE_INFINITY }).element;
}

/**
 * Get the target index based on placeholder position
 * @param {HTMLElement} cardsContainer - The .column__cards container
 * @returns {number} Target insertion index
 */
function getTargetIndex(cardsContainer) {
  if (!currentPlaceholder) return 0;

  const children = [...cardsContainer.children];
  const placeholderIndex = children.indexOf(currentPlaceholder);

  // Count only actual cards before the placeholder (skip placeholder itself and dragging card)
  let index = 0;
  for (let i = 0; i < placeholderIndex; i++) {
    if (children[i].classList.contains('card') && !children[i].classList.contains('card--dragging')) {
      index++;
    }
  }

  return index;
}

/**
 * Clean up drag state (counters, placeholder, highlight classes)
 */
function cleanupDragState() {
  dragEnterCounters.clear();
  draggedData = null;

  if (currentPlaceholder) {
    currentPlaceholder.remove();
    currentPlaceholder = null;
  }

  // Remove all drag-over classes
  document.querySelectorAll('.column__cards--drag-over').forEach(el => {
    el.classList.remove('column__cards--drag-over');
  });
}
