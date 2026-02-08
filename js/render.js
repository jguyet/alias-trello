// DOM rendering functions for the Kanban board

import { LABEL_COLORS } from './board.js';

/**
 * Render a single card element
 * @param {Object} card - Card data with id, title, description
 * @returns {HTMLElement} Card DOM element
 */
function renderCard(card) {
  const cardEl = document.createElement('div');
  cardEl.className = 'card';
  cardEl.setAttribute('data-card-id', card.id);
  cardEl.setAttribute('draggable', 'true');

  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'card__delete';
  deleteBtn.setAttribute('aria-label', 'Delete card');
  deleteBtn.innerHTML = '&times;';

  cardEl.appendChild(deleteBtn);

  // Render labels if card has any
  const labels = card.labels || [];
  if (labels.length > 0) {
    const labelsContainer = document.createElement('div');
    labelsContainer.className = 'card__labels';
    labels.forEach(colorName => {
      const labelEl = document.createElement('span');
      labelEl.className = `card__label card__label--${colorName}`;
      labelsContainer.appendChild(labelEl);
    });
    cardEl.appendChild(labelsContainer);
  }

  const titleEl = document.createElement('div');
  titleEl.className = 'card__title';
  titleEl.textContent = card.title;

  cardEl.appendChild(titleEl);
  return cardEl;
}

/**
 * Render a single column with its cards
 * @param {Object} column - Column data with id, title, cards array
 * @returns {HTMLElement} Column DOM element
 */
function renderColumn(column) {
  const columnEl = document.createElement('section');
  columnEl.className = 'column';
  columnEl.setAttribute('data-column-id', column.id);
  columnEl.setAttribute('role', 'region');
  columnEl.setAttribute('aria-label', column.title);

  const headerEl = document.createElement('div');
  headerEl.className = 'column__header';

  const titleEl = document.createElement('h2');
  titleEl.className = 'column__title';
  titleEl.textContent = column.title;

  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'column__delete';
  deleteBtn.innerHTML = '&times;';

  headerEl.appendChild(titleEl);
  headerEl.appendChild(deleteBtn);

  const cardsContainerEl = document.createElement('div');
  cardsContainerEl.className = 'column__cards';

  column.cards.forEach(card => {
    const cardEl = renderCard(card);
    cardsContainerEl.appendChild(cardEl);
  });

  const addCardBtn = document.createElement('button');
  addCardBtn.className = 'add-card-btn';
  addCardBtn.textContent = '+ Add a card';

  columnEl.appendChild(headerEl);
  columnEl.appendChild(cardsContainerEl);
  columnEl.appendChild(addCardBtn);

  return columnEl;
}

/**
 * Render the board header with title
 * @param {Object} boardData - Board data with name field
 * @param {HTMLElement} headerEl - Header DOM element to render into
 */
export function renderHeader(boardData, headerEl) {
  headerEl.innerHTML = '';
  const titleEl = document.createElement('h1');
  titleEl.className = 'header__title';
  titleEl.textContent = boardData.name;
  headerEl.appendChild(titleEl);
}

/**
 * Render the entire board
 * @param {Object} boardData - Board data with columns array
 * @param {HTMLElement} containerEl - DOM element to render into
 */
export function renderBoard(boardData, containerEl) {
  // Clear existing content
  containerEl.innerHTML = '';

  // Render each column
  boardData.columns.forEach(column => {
    const columnEl = renderColumn(column);
    containerEl.appendChild(columnEl);
  });

  // Render "Add another list" placeholder
  const addColumnEl = document.createElement('div');
  addColumnEl.className = 'add-column';

  const addColumnBtn = document.createElement('button');
  addColumnBtn.className = 'add-column__btn';
  addColumnBtn.textContent = '+ Add another list';

  addColumnEl.appendChild(addColumnBtn);
  containerEl.appendChild(addColumnEl);
}
