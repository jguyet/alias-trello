// Board data model and localStorage persistence

const STORAGE_KEY = 'kanban-board';

export const LABEL_COLORS = [
  { name: 'green',  hex: '#61BD4F' },
  { name: 'yellow', hex: '#F2D600' },
  { name: 'orange', hex: '#FF9F1A' },
  { name: 'red',    hex: '#EB5A46' },
  { name: 'purple', hex: '#C377E0' },
  { name: 'blue',   hex: '#0079BF' }
];

const DEFAULT_BOARD = {
  name: "My Kanban Board",
  columns: [
    {
      id: "col-1",
      title: "To Do",
      cards: [
        { id: "card-1", title: "Research project requirements", description: "" },
        { id: "card-2", title: "Create wireframe mockups", description: "" }
      ]
    },
    {
      id: "col-2",
      title: "In Progress",
      cards: [
        { id: "card-3", title: "Set up development environment", description: "" }
      ]
    },
    {
      id: "col-3",
      title: "Done",
      cards: [
        { id: "card-4", title: "Define project scope", description: "" },
        { id: "card-5", title: "Choose tech stack", description: "" }
      ]
    }
  ]
};

/**
 * Load board data from localStorage, or return default board if none exists
 * @returns {Object} Board data object with columns array
 */
export function getBoard() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const board = JSON.parse(stored);
      // Backward compatibility: add default name if missing
      if (!board.name) {
        board.name = "My Kanban Board";
      }
      return board;
    }
  } catch (error) {
    console.warn('Failed to load board from localStorage:', error);
  }
  return DEFAULT_BOARD;
}

/**
 * Save board data to localStorage
 * @param {Object} boardData - Board data object with columns array
 */
export function saveBoard(boardData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(boardData));
  } catch (error) {
    console.error('Failed to save board to localStorage:', error);
  }
}

/**
 * Move a card from one column to another, or reorder within same column
 * @param {string} cardId - ID of the card to move
 * @param {string} sourceColumnId - ID of the source column
 * @param {string} targetColumnId - ID of the target column
 * @param {number} targetIndex - Index where card should be inserted in target column
 * @returns {Object} Updated board data
 */
export function moveCard(cardId, sourceColumnId, targetColumnId, targetIndex) {
  const boardData = getBoard();

  // Find source and target columns
  const sourceColumn = boardData.columns.find(col => col.id === sourceColumnId);
  const targetColumn = boardData.columns.find(col => col.id === targetColumnId);

  if (!sourceColumn || !targetColumn) {
    console.error('Source or target column not found');
    return boardData;
  }

  // Find and remove card from source column
  const cardIndex = sourceColumn.cards.findIndex(card => card.id === cardId);
  if (cardIndex === -1) {
    console.error('Card not found in source column');
    return boardData;
  }

  const [card] = sourceColumn.cards.splice(cardIndex, 1);

  // Insert card into target column at specified index
  targetColumn.cards.splice(targetIndex, 0, card);

  // Save updated board data
  saveBoard(boardData);

  return boardData;
}

/**
 * Add a new card to a column
 * @param {string} columnId - ID of the column to add card to
 * @param {string} title - Title of the new card
 * @returns {Object} Updated board data
 */
export function addCard(columnId, title) {
  const boardData = getBoard();
  const column = boardData.columns.find(col => col.id === columnId);
  if (!column) return boardData;
  const newCard = {
    id: 'card-' + Date.now(),
    title: title.trim(),
    description: '',
    labels: []
  };
  column.cards.push(newCard);
  saveBoard(boardData);
  return boardData;
}

/**
 * Delete a card from a column
 * @param {string} columnId - ID of the column containing the card
 * @param {string} cardId - ID of the card to delete
 * @returns {Object} Updated board data
 */
export function deleteCard(columnId, cardId) {
  const boardData = getBoard();
  const column = boardData.columns.find(col => col.id === columnId);
  if (!column) return boardData;
  column.cards = column.cards.filter(card => card.id !== cardId);
  saveBoard(boardData);
  return boardData;
}

/**
 * Update a card with partial updates
 * @param {string} columnId - ID of the column containing the card
 * @param {string} cardId - ID of the card to update
 * @param {Object} updates - Partial updates object (e.g., { title: "new title" })
 * @returns {Object} Updated board data
 */
export function updateCard(columnId, cardId, updates) {
  const boardData = getBoard();
  const column = boardData.columns.find(col => col.id === columnId);
  if (!column) return boardData;
  const card = column.cards.find(c => c.id === cardId);
  if (!card) return boardData;
  Object.assign(card, updates);
  saveBoard(boardData);
  return boardData;
}

/**
 * Add a new column to the board
 * @param {string} title - Title of the new column
 * @returns {Object} Updated board data
 */
export function addColumn(title) {
  const boardData = getBoard();
  const trimmedTitle = title.trim();
  if (!trimmedTitle) return boardData;
  const newColumn = {
    id: 'col-' + Date.now(),
    title: trimmedTitle,
    cards: []
  };
  boardData.columns.push(newColumn);
  saveBoard(boardData);
  return boardData;
}

/**
 * Delete a column from the board
 * @param {string} columnId - ID of the column to delete
 * @returns {Object} Updated board data
 */
export function deleteColumn(columnId) {
  const boardData = getBoard();
  boardData.columns = boardData.columns.filter(col => col.id !== columnId);
  saveBoard(boardData);
  return boardData;
}
