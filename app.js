'use strict';

const STORAGE_KEY = 'vi_tui_tien_pwa_v1';
const IDB_NAME = 'vi_tui_tien_idb';
const IDB_STORE = 'app_state';
const IDB_RECORD_KEY = 'main';
const LOCK_STORAGE_KEY = 'vi_tui_tien_lock_v1';
const IDB_LOCK_KEY = 'lock_config';

const DEFAULT_CATEGORIES = [
  { id: 'food', name: 'Ăn uống', icon: '🍔', color: '#F97316', bg: '#FFF7ED' },
  { id: 'housing', name: 'Nhà cửa & Hóa đơn', icon: '🏠', color: '#3B82F6', bg: '#EFF6FF' },
  { id: 'kids', name: 'Con cái & Học tập', icon: '🍼', color: '#EC4899', bg: '#FDF2F8' },
  { id: 'transport', name: 'Di chuyển & Xăng xe', icon: '🛵', color: '#8B5CF6', bg: '#F5F3FF' },
  { id: 'shopping', name: 'Mua sắm cá nhân', icon: '🛍️', color: '#14B8A6', bg: '#F0FDFA' },
  { id: 'health', name: 'Sức khỏe & Y tế', icon: '💊', color: '#EF4444', bg: '#FEF2F2' },
  { id: 'entertainment', name: 'Giải trí & Cafe', icon: '☕', color: '#EAB308', bg: '#FEFCE8' },
  { id: 'saving_transfer', name: 'Tích lũy / Khác', icon: '✨', color: '#64748B', bg: '#F8FAFC' }
];

const DEFAULT_INCOME_CATEGORIES = [
  { id: 'inc_salary', name: 'Lương', icon: '💼', color: '#10B981', bg: '#ECFDF5' },
  { id: 'inc_bonus', name: 'Thưởng', icon: '🎁', color: '#059669', bg: '#D1FAE5' },
  { id: 'inc_business', name: 'Kinh doanh', icon: '📈', color: '#0EA5E9', bg: '#F0F9FF' },
  { id: 'inc_invest', name: 'Đầu tư / Lãi', icon: '💎', color: '#8B5CF6', bg: '#F5F3FF' },
  { id: 'inc_other', name: 'Thu nhập khác', icon: '💰', color: '#14B8A6', bg: '#F0FDFA' }
];

const CATEGORY_ICONS = [
  '🍔', '🍜', '🍕', '🍱', '☕', '🧋', '🍺', '🛒',
  '🏠', '⚡', '💧', '📶', '📱', '🔧', '🧹', '🛋️',
  '🍼', '🧸', '🎓', '📚', '🛵', '🚗', '⛽', '🚕',
  '✈️', '🏨', '🏖️', '🛍️', '👕', '👟', '💄', '💈',
  '💊', '🏥', '🦷', '🏋️', '🎬', '🎮', '🎵', '⚽',
  '🐾', '🎁', '💐', '🧧', '💳', '🧾', '💰', '✨'
];

const INCOME_CATEGORY_ICONS = [
  '💼', '💵', '💰', '💎', '📈', '📊', '🏦', '💳',
  '🪙', '🧧', '🎁', '🎉', '🏆', '🤝', '💻', '🛒',
  '🏪', '🏠', '🚗', '✈️', '🌱', '🌾', '🧾', '🔄',
  '💸', '🎯', '⭐', '✨', '👑', '🔑', '📦', '🏅'
];

const CATEGORY_COLORS = [
  { hex: '#F97316', bg: '#FFF7ED' },
  { hex: '#3B82F6', bg: '#EFF6FF' },
  { hex: '#EC4899', bg: '#FDF2F8' },
  { hex: '#8B5CF6', bg: '#F5F3FF' },
  { hex: '#14B8A6', bg: '#F0FDFA' },
  { hex: '#EF4444', bg: '#FEF2F2' },
  { hex: '#EAB308', bg: '#FEFCE8' },
  { hex: '#10B981', bg: '#ECFDF5' },
  { hex: '#6366F1', bg: '#EEF2FF' },
  { hex: '#64748B', bg: '#F8FAFC' }
];

const POCKET_COLORS = [
  { id: 'blue', hex: '#007AFF', soft: '#EFF6FF' },
  { id: 'emerald', hex: '#10B981', soft: '#ECFDF5' },
  { id: 'pink', hex: '#EC4899', soft: '#FDF2F8' },
  { id: 'amber', hex: '#F59E0B', soft: '#FFFBEB' },
  { id: 'violet', hex: '#8B5CF6', soft: '#F5F3FF' },
  { id: 'slate', hex: '#475569', soft: '#F8FAFC' }
];

const POCKET_ICONS = [
  '🏠', '👤', '🍼', '🐷', '💰', '💵', '💳', '🏦',
  '💎', '📈', '🚗', '🛵', '✈️', '🏖️', '💼', '🎓',
  '🎁', '🧧', '🛒', '🍔', '☕', '💊', '🏋️', '🐾',
  '❤️', '🛡️', '🎯', '✨'
];

const state = {
  activeTab: 'home',
  reportPeriod: 'month',
  reportOffset: 0,
  selectedPocketFilter: 'all',
  includedPocketIds: null,
  pockets: [],
  categories: [],
  incomeCategories: [],
  transactions: [],
  recurring: []
};

let pendingTxDraft = null;

function cloneDefaultCategories() {
  return DEFAULT_CATEGORIES.map(c => ({ ...c }));
}

function cloneDefaultIncomeCategories() {
  return DEFAULT_INCOME_CATEGORIES.map(c => ({ ...c }));
}

function getCategoryList(kind = 'expense') {
  return kind === 'income' ? state.incomeCategories : state.categories;
}

function getCategoryById(id, kind = 'expense') {
  const list = getCategoryList(kind);
  const found = list.find(c => c.id === id);
  if (found) return found;
  if (list.length > 0) return list[list.length - 1];
  return kind === 'income'
    ? { id: 'inc_other', name: 'Thu nhập khác', icon: '💰', color: '#10B981', bg: '#ECFDF5' }
    : { id: 'other', name: 'Khác', icon: '✨', color: '#64748B', bg: '#F8FAFC' };
}

function countCategoryUsage(catId, kind = 'expense') {
  if (kind === 'income') {
    const txCount = state.transactions.filter(t => t.type === 'income' && t.categoryId === catId).length;
    return { txCount, recCount: 0, total: txCount };
  }
  const txCount = state.transactions.filter(t => t.type === 'expense' && t.categoryId === catId).length;
  const recCount = state.recurring.filter(r => r.categoryId === catId).length;
  return { txCount, recCount, total: txCount + recCount };
}

// ============================================================================
// 1. PERSISTENCE (IndexedDB + localStorage sync)
// ============================================================================
function openIDB() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('No IndexedDB'));
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbReadKey(key) {
  try {
    const db = await openIDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    return null;
  }
}

async function idbWriteKey(key, payload) {
  try {
    const db = await openIDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(payload, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {}
}

async function idbRead() {
  return idbReadKey(IDB_RECORD_KEY);
}

async function idbWrite(payload) {
  return idbWriteKey(IDB_RECORD_KEY, payload);
}

function getPersistPayload() {
  return {
    version: 6,
    updatedAt: new Date().toISOString(),
    includedPocketIds: state.includedPocketIds,
    pockets: state.pockets,
    categories: state.categories,
    incomeCategories: state.incomeCategories,
    transactions: state.transactions,
    recurring: state.recurring
  };
}

function saveState() {
  const payload = getPersistPayload();
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(payload)); } catch (e) {}
  idbWrite(payload);
}

function hydrateFromObject(data) {
  state.pockets = data.pockets;
  if (Array.isArray(data.includedPocketIds)) {
    const validIds = new Set(state.pockets.map(p => p.id));
    state.includedPocketIds = data.includedPocketIds.filter(id => validIds.has(id));
  } else {
    state.includedPocketIds = null;
  }
  const hasCats = Array.isArray(data.categories) && data.categories.length > 0;
  const hasIncCats = Array.isArray(data.incomeCategories) && data.incomeCategories.length > 0;
  state.categories = hasCats ? data.categories : cloneDefaultCategories();
  state.incomeCategories = hasIncCats ? data.incomeCategories : cloneDefaultIncomeCategories();
  state.transactions = Array.isArray(data.transactions) ? data.transactions : [];
  state.recurring = Array.isArray(data.recurring) ? data.recurring : [];
  return !hasCats || !hasIncCats;
}

async function loadStateAsync() {
  const idbData = await idbRead();
  if (idbData && Array.isArray(idbData.pockets) && idbData.pockets.length > 0) {
    const migrated = hydrateFromObject(idbData);
    if (migrated) saveState();
    return true;
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.pockets) && parsed.pockets.length > 0) {
        hydrateFromObject(parsed);
        saveState();
        return true;
      }
    }
  } catch (e) {}
  return false;
}

// ============================================================================
// 2. HELPERS
// ============================================================================
function toLocalISO(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function todayISO() { return toLocalISO(new Date()); }

function parseISO(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatVND(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('vi-VN').format(Math.round(num)) + ' ₫';
}

function formatShortVND(amount) {
  const num = Math.abs(Number(amount) || 0);
  if (num >= 1000000) {
    const v = num / 1000000;
    return (num % 1000000 === 0 ? v.toFixed(0) : v.toFixed(1)).replace('.', ',') + 'tr';
  }
  if (num >= 1000) return Math.round(num / 1000) + 'k';
  return String(num);
}

function formatDateVN(iso) {
  const d = parseISO(iso);
  const today = todayISO();
  const yesterday = toLocalISO(new Date(Date.now() - 86400000));
  if (iso === today) return 'Hôm nay';
  if (iso === yesterday) return 'Hôm qua';
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

// Safe numeric & math formula input helpers (zero eval, blocks all text)
function sanitizeAmountText(raw) {
  return String(raw || '')
    .replace(/[*]/g, '×')
    .replace(/[/]/g, '÷')
    .replace(/[^0-9+\-−×÷().,\s]/g, '');
}

function parseAmountNumberToken(tok) {
  if (!tok || !/\d/.test(tok)) return NaN;
  const hasDot = tok.includes('.');
  const hasComma = tok.includes(',');
  let normalized = tok;
  if (hasDot && hasComma) {
    if (tok.lastIndexOf(',') > tok.lastIndexOf('.')) {
      normalized = tok.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = tok.replace(/,/g, '');
    }
  } else if (hasDot) {
    if (/^\d{1,3}(\.\d{3})+$/.test(tok)) {
      normalized = tok.replace(/\./g, '');
    } else if ((tok.match(/\./g) || []).length > 1) {
      return NaN;
    }
  } else if (hasComma) {
    if (/^\d{1,3}(,\d{3})+$/.test(tok)) {
      normalized = tok.replace(/,/g, '');
    } else if ((tok.match(/,/g) || []).length > 1) {
      return NaN;
    } else {
      normalized = tok.replace(',', '.');
    }
  }
  const num = Number(normalized);
  return Number.isFinite(num) ? num : NaN;
}

function evalAmountExpression(raw) {
  const cleaned = String(raw || '')
    .replace(/[×]/g, '*')
    .replace(/[÷]/g, '/')
    .replace(/[−]/g, '-')
    .replace(/\s+/g, '');

  if (!cleaned) return { ok: false, empty: true, error: '' };
  if (/[^0-9+\-*/().,]/.test(cleaned)) {
    return { ok: false, error: 'Chỉ được nhập số và phép tính' };
  }

  const tokens = [];
  let i = 0;
  while (i < cleaned.length) {
    const ch = cleaned[i];
    if (/[0-9.,]/.test(ch)) {
      let j = i;
      while (j < cleaned.length && /[0-9.,]/.test(cleaned[j])) j++;
      const num = parseAmountNumberToken(cleaned.slice(i, j));
      if (!Number.isFinite(num)) return { ok: false, error: 'Số không hợp lệ' };
      tokens.push({ type: 'num', val: num });
      i = j;
    } else if ('+-*/()'.includes(ch)) {
      tokens.push({ type: 'op', val: ch });
      i++;
    } else {
      return { ok: false, error: 'Ký tự không hợp lệ' };
    }
  }

  let pos = 0;
  let divZero = false;
  const peek = () => tokens[pos] || null;
  const consume = () => tokens[pos++];

  function parseExpr() {
    let left = parseTerm();
    if (left === null) return null;
    while (peek() && peek().type === 'op' && (peek().val === '+' || peek().val === '-')) {
      const op = consume().val;
      const right = parseTerm();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm() {
    let left = parseUnary();
    if (left === null) return null;
    while (peek() && peek().type === 'op' && (peek().val === '*' || peek().val === '/')) {
      const op = consume().val;
      const right = parseUnary();
      if (right === null) return null;
      if (op === '/') {
        if (right === 0) { divZero = true; return null; }
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  }

  function parseUnary() {
    if (peek() && peek().type === 'op' && (peek().val === '+' || peek().val === '-')) {
      const op = consume().val;
      const val = parseUnary();
      if (val === null) return null;
      return op === '-' ? -val : val;
    }
    return parsePrimary();
  }

  function parsePrimary() {
    const tok = peek();
    if (!tok) return null;
    if (tok.type === 'num') {
      consume();
      return tok.val;
    }
    if (tok.type === 'op' && tok.val === '(') {
      consume();
      const val = parseExpr();
      if (val === null) return null;
      if (!peek() || peek().type !== 'op' || peek().val !== ')') return null;
      consume();
      return val;
    }
    return null;
  }

  const result = parseExpr();
  if (divZero) return { ok: false, error: 'Không thể chia cho 0' };
  if (result === null || pos !== tokens.length || !Number.isFinite(result)) {
    return { ok: false, error: 'Công thức chưa hoàn chỉnh' };
  }
  if (Math.abs(result) > 1e13) {
    return { ok: false, error: 'Số tiền quá lớn' };
  }
  const isFormula = /[+\-*/()]/.test(cleaned.slice(1)) || cleaned.startsWith('(');
  return { ok: true, value: Math.round(result), isFormula };
}

function updateAmountPreview(inputId, allowNegative = false) {
  const input = document.getElementById(inputId);
  const preview = document.getElementById(`${inputId}-preview`);
  if (!input || !preview) return;

  const res = evalAmountExpression(input.value);
  preview.classList.remove('muted', 'error');

  if (res.empty) {
    preview.classList.add('muted');
    preview.textContent = allowNegative
      ? 'Nhập số hoặc công thức (+ − × ÷)'
      : 'Nhập số hoặc công thức (VD: 45000×2+15000)';
    return;
  }
  if (!res.ok) {
    preview.classList.add('error');
    preview.textContent = res.error;
    return;
  }
  if (!allowNegative && res.value <= 0) {
    preview.classList.add('error');
    preview.textContent = 'Số tiền phải lớn hơn 0';
    return;
  }
  preview.innerHTML = `<span>= ${formatVND(res.value)}</span>${res.isFormula ? '<span style="font-size:10px;opacity:0.75;font-weight:600;">Công thức</span>' : ''}`;
}

function handleAmountKeydown(e, inputId, allowNegative = false) {
  if (e.key === '=') {
    e.preventDefault();
    insertAmountOp(inputId, '=', allowNegative);
    return;
  }
  if (e.key && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (!/[0-9+\-−*×/÷().,\s]/.test(e.key)) {
      e.preventDefault();
    }
  }
}

function handleAmountInput(inputEl, allowNegative = false) {
  if (!inputEl) return;
  const orig = inputEl.value;
  const start = inputEl.selectionStart;
  const sanitized = sanitizeAmountText(orig);
  if (sanitized !== orig) {
    const beforeSanitized = typeof start === 'number'
      ? sanitizeAmountText(orig.slice(0, start))
      : sanitized;
    inputEl.value = sanitized;
    if (typeof start === 'number') {
      const pos = beforeSanitized.length;
      try { inputEl.setSelectionRange(pos, pos); } catch (e) {}
    }
  }
  updateAmountPreview(inputEl.id, allowNegative);
}

function insertAmountOp(inputId, op, allowNegative = false) {
  const input = document.getElementById(inputId);
  if (!input) return;

  if (op === '=') {
    const res = evalAmountExpression(input.value);
    if (!res.ok) {
      if (!res.empty) showToast(res.error);
      updateAmountPreview(inputId, allowNegative);
      return;
    }
    if (!allowNegative && res.value <= 0) {
      showToast('Số tiền phải lớn hơn 0');
      updateAmountPreview(inputId, allowNegative);
      return;
    }
    input.value = String(res.value);
    updateAmountPreview(inputId, allowNegative);
    input.focus();
    return;
  }

  const val = input.value;
  const start = typeof input.selectionStart === 'number' ? input.selectionStart : val.length;
  const end = typeof input.selectionEnd === 'number' ? input.selectionEnd : val.length;

  if (!val.trim() && op !== '−') {
    input.focus();
    return;
  }

  let before = val.slice(0, start);
  const after = val.slice(end);
  if (/[+\-−×÷]\s*$/.test(before)) {
    before = before.replace(/[+\-−×÷]\s*$/, '');
  }
  input.value = `${before}${op}${after}`;
  const nextPos = before.length + op.length;
  input.focus();
  try { input.setSelectionRange(nextPos, nextPos); } catch (e) {}
  updateAmountPreview(inputId, allowNegative);
}

function renderAmountBoxHTML(id, { value = '', placeholder = '0', allowNegative = false, showQuickChips = false } = {}) {
  const chipsHTML = showQuickChips ? `
    <div class="quick-chips">
      ${[50000, 100000, 200000, 500000].map(v => `<button type="button" class="quick-chip" onmousedown="event.preventDefault()" onclick="addQuickAmount(${v})">+${formatShortVND(v)}</button>`).join('')}
    </div>
  ` : '';

  return `
    <div class="amount-box">
      <div class="amount-input-wrap">
        <input type="text" id="${id}" class="amount-input tabular-nums" inputmode="decimal" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="${escapeHtml(placeholder)}" value="${escapeHtml(value)}" onkeydown="handleAmountKeydown(event, '${id}', ${allowNegative})" oninput="handleAmountInput(this, ${allowNegative})" />
        <span class="amount-unit">₫</span>
      </div>
      <div id="${id}-preview" class="amount-preview muted tabular-nums"></div>
      <div class="math-bar">
        <button type="button" class="math-btn" onmousedown="event.preventDefault()" onclick="insertAmountOp('${id}', '+', ${allowNegative})" aria-label="Cộng">+</button>
        <button type="button" class="math-btn" onmousedown="event.preventDefault()" onclick="insertAmountOp('${id}', '−', ${allowNegative})" aria-label="Trừ">−</button>
        <button type="button" class="math-btn" onmousedown="event.preventDefault()" onclick="insertAmountOp('${id}', '×', ${allowNegative})" aria-label="Nhân">×</button>
        <button type="button" class="math-btn" onmousedown="event.preventDefault()" onclick="insertAmountOp('${id}', '÷', ${allowNegative})" aria-label="Chia">÷</button>
        <button type="button" class="math-btn eq" onmousedown="event.preventDefault()" onclick="insertAmountOp('${id}', '=', ${allowNegative})" aria-label="Tính kết quả">=</button>
      </div>
      ${chipsHTML}
    </div>
  `;
}

function seedSampleData() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const mkDate = (monthOffset, day) => {
    const d = new Date(y, m + monthOffset, Math.min(day, 28));
    return d > now ? toLocalISO(now) : toLocalISO(d);
  };
  const curYM = `${y}-${String(m + 1).padStart(2, '0')}`;

  state.categories = cloneDefaultCategories();
  state.incomeCategories = cloneDefaultIncomeCategories();
  state.includedPocketIds = null;

  state.pockets = [
    { id: 'pk_house', name: 'Tiền nhà', icon: '🏠', color: '#007AFF', soft: '#EFF6FF', initialBalance: 38000000 },
    { id: 'pk_personal', name: 'Tiền cá nhân', icon: '👤', color: '#8B5CF6', soft: '#F5F3FF', initialBalance: 11500000 },
    { id: 'pk_kids', name: 'Tiền cho bé', icon: '🍼', color: '#EC4899', soft: '#FDF2F8', initialBalance: 14000000 },
    { id: 'pk_saving', name: 'Tiền tiết kiệm', icon: '🐷', color: '#10B981', soft: '#ECFDF5', initialBalance: 30000000 }
  ];

  state.recurring = [
    { id: 'rec_rent', title: 'Tiền thuê nhà', amount: 7500000, dayOfMonth: 5, pocketId: 'pk_house', categoryId: 'housing', active: true, lastAppliedYM: curYM },
    { id: 'rec_school', title: 'Học phí mầm non cho bé', amount: 3200000, dayOfMonth: 10, pocketId: 'pk_kids', categoryId: 'kids', active: true, lastAppliedYM: curYM },
    { id: 'rec_internet', title: 'Internet & Điện thoại', amount: 450000, dayOfMonth: 15, pocketId: 'pk_house', categoryId: 'housing', active: true, lastAppliedYM: '' }
  ];

  state.transactions = [
    { id: uid('tx'), type: 'expense', amount: 7500000, pocketId: 'pk_house', categoryId: 'housing', date: mkDate(0, 5), note: 'Tiền thuê nhà (Định kỳ)', recurringId: 'rec_rent' },
    { id: uid('tx'), type: 'expense', amount: 3200000, pocketId: 'pk_kids', categoryId: 'kids', date: mkDate(0, 10), note: 'Học phí mầm non cho bé (Định kỳ)', recurringId: 'rec_school' },
    { id: uid('tx'), type: 'expense', amount: 145000, pocketId: 'pk_personal', categoryId: 'food', date: todayISO(), note: 'Cơm trưa & cà phê sáng' },
    { id: uid('tx'), type: 'expense', amount: 420000, pocketId: 'pk_kids', categoryId: 'kids', date: mkDate(0, Math.max(1, now.getDate() - 1)), note: 'Mua tã và sữa cho bé' },
    { id: uid('tx'), type: 'expense', amount: 180000, pocketId: 'pk_personal', categoryId: 'transport', date: mkDate(0, Math.max(1, now.getDate() - 2)), note: 'Đổ xăng & gửi xe' },
    { id: uid('tx'), type: 'expense', amount: 650000, pocketId: 'pk_house', categoryId: 'food', date: mkDate(0, Math.max(1, now.getDate() - 3)), note: 'Đi siêu thị cuối tuần' },
    { id: uid('tx'), type: 'expense', amount: 340000, pocketId: 'pk_personal', categoryId: 'shopping', date: mkDate(0, Math.max(1, now.getDate() - 4)), note: 'Đồ dùng cá nhân' },
    { id: uid('tx'), type: 'expense', amount: 890000, pocketId: 'pk_house', categoryId: 'housing', date: mkDate(0, 3), note: 'Tiền điện & nước tháng trước' },
    { id: uid('tx'), type: 'income', amount: 5000000, pocketId: 'pk_saving', categoryId: 'inc_salary', date: mkDate(0, 2), note: 'Trích lương vào quỹ tiết kiệm' },
    { id: uid('tx'), type: 'income', amount: 2500000, pocketId: 'pk_personal', categoryId: 'inc_bonus', date: mkDate(0, Math.min(12, Math.max(2, now.getDate()))), note: 'Thưởng dự án tháng này' },
    { id: uid('tx'), type: 'income', amount: 18000000, pocketId: 'pk_house', categoryId: 'inc_salary', date: mkDate(-1, 5), note: 'Lương tháng trước' },
    { id: uid('tx'), type: 'income', amount: 16500000, pocketId: 'pk_house', categoryId: 'inc_salary', date: mkDate(-2, 5), note: 'Lương T-2' },
    { id: uid('tx'), type: 'expense', amount: 7500000, pocketId: 'pk_house', categoryId: 'housing', date: mkDate(-1, 5), note: 'Tiền thuê nhà T-1' },
    { id: uid('tx'), type: 'expense', amount: 3200000, pocketId: 'pk_kids', categoryId: 'kids', date: mkDate(-1, 10), note: 'Học phí cho bé T-1' },
    { id: uid('tx'), type: 'expense', amount: 2450000, pocketId: 'pk_personal', categoryId: 'food', date: mkDate(-1, 18), note: 'Ăn uống tháng trước' },
    { id: uid('tx'), type: 'expense', amount: 950000, pocketId: 'pk_personal', categoryId: 'entertainment', date: mkDate(-1, 22), note: 'Xem phim & gặp bạn bè' },
    { id: uid('tx'), type: 'expense', amount: 7500000, pocketId: 'pk_house', categoryId: 'housing', date: mkDate(-2, 5), note: 'Tiền thuê nhà T-2' },
    { id: uid('tx'), type: 'expense', amount: 1850000, pocketId: 'pk_kids', categoryId: 'health', date: mkDate(-2, 14), note: 'Khám định kỳ & vitamin cho bé' },
    { id: uid('tx'), type: 'expense', amount: 2100000, pocketId: 'pk_personal', categoryId: 'shopping', date: mkDate(-3, 12), note: 'Mua giày & quần áo' },
    { id: uid('tx'), type: 'expense', amount: 7500000, pocketId: 'pk_house', categoryId: 'housing', date: mkDate(-4, 5), note: 'Tiền thuê nhà' }
  ];
  saveState();
}

// ============================================================================
// 3. DOMAIN CALCULATIONS
// ============================================================================
function getPocketName(id) {
  const found = state.pockets.find(p => p.id === id);
  return found ? found.name : 'Không rõ';
}

function getPocketBalance(pocketId) {
  const pocket = state.pockets.find(p => p.id === pocketId);
  if (!pocket) return 0;
  let bal = Number(pocket.initialBalance) || 0;
  for (const tx of state.transactions) {
    if (tx.type === 'expense' && tx.pocketId === pocketId) bal -= tx.amount;
    else if (tx.type === 'income' && tx.pocketId === pocketId) bal += tx.amount;
    else if (tx.type === 'transfer') {
      if (tx.pocketId === pocketId) bal -= tx.amount;
      if (tx.toPocketId === pocketId) bal += tx.amount;
    }
  }
  return bal;
}

function getTotalBalance() {
  return state.pockets.reduce((sum, p) => sum + getPocketBalance(p.id), 0);
}

function getIncludedPocketIds() {
  if (!Array.isArray(state.includedPocketIds)) return state.pockets.map(p => p.id);
  const validSet = new Set(state.pockets.map(p => p.id));
  return state.includedPocketIds.filter(id => validSet.has(id));
}

function isCustomBalanceScope() {
  if (!Array.isArray(state.includedPocketIds)) return false;
  return new Set(getIncludedPocketIds()).size !== state.pockets.length;
}

function getSelectedTotalBalance() {
  return getIncludedPocketIds().reduce((sum, id) => sum + getPocketBalance(id), 0);
}

function getDueRecurringItems() {
  const now = new Date();
  const curYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const curDay = now.getDate();
  return state.recurring.filter(r => r.active && r.lastAppliedYM !== curYM && r.dayOfMonth <= curDay);
}

function applyRecurringItem(recId, silent = false) {
  const rec = state.recurring.find(r => r.id === recId);
  if (!rec) return;
  const now = new Date();
  const curYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const maxDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const applyDay = Math.min(rec.dayOfMonth, maxDay);
  const txDate = `${curYM}-${String(applyDay).padStart(2, '0')}`;

  state.transactions.unshift({
    id: uid('tx'),
    type: 'expense',
    amount: Number(rec.amount),
    pocketId: rec.pocketId,
    categoryId: rec.categoryId,
    date: txDate,
    note: `${rec.title} (Định kỳ)`,
    recurringId: rec.id
  });
  rec.lastAppliedYM = curYM;
  saveState();
  if (!silent) {
    showToast(`Đã ghi khoản "${rec.title}"`);
    render();
  }
}

function applyAllDueRecurring() {
  const due = getDueRecurringItems();
  if (due.length === 0) return;
  due.forEach(r => applyRecurringItem(r.id, true));
  saveState();
  showToast(`Đã tự động ghi ${due.length} khoản định kỳ tháng này`);
  render();
}

function getPeriodBounds(period, offset) {
  const now = new Date();
  let start, end, label;
  if (period === 'day') {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59);
    label = offset === 0 ? `Hôm nay (${d.getDate()}/${d.getMonth() + 1})` : `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
  } else if (period === 'week') {
    const day = now.getDay();
    const diffToMon = day === 0 ? -6 : 1 - day;
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMon + offset * 7);
    end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, 23, 59, 59);
    label = `${start.getDate()}/${start.getMonth() + 1} – ${end.getDate()}/${end.getMonth() + 1}`;
  } else if (period === 'month') {
    const target = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    start = new Date(target.getFullYear(), target.getMonth(), 1);
    end = new Date(target.getFullYear(), target.getMonth() + 1, 0, 23, 59, 59);
    label = `Tháng ${target.getMonth() + 1}/${target.getFullYear()}`;
  } else if (period === 'quarter') {
    const curQ = Math.floor(now.getMonth() / 3);
    const totalQ = now.getFullYear() * 4 + curQ + offset;
    const qYear = Math.floor(totalQ / 4);
    const qIdx = ((totalQ % 4) + 4) % 4;
    start = new Date(qYear, qIdx * 3, 1);
    end = new Date(qYear, qIdx * 3 + 3, 0, 23, 59, 59);
    label = `Quý ${qIdx + 1}/${qYear}`;
  } else {
    const yr = now.getFullYear() + offset;
    start = new Date(yr, 0, 1);
    end = new Date(yr, 11, 31, 23, 59, 59);
    label = `Năm ${yr}`;
  }
  return { start, end, label };
}

function filterTransactionsByRange(start, end, typeFilter = null) {
  const startISO = toLocalISO(start);
  const endISO = toLocalISO(end);
  return state.transactions.filter(tx => {
    if (tx.date < startISO || tx.date > endISO) return false;
    if (typeFilter && tx.type !== typeFilter) return false;
    return true;
  });
}

// ============================================================================
// 4. NATIVE SVG CHARTS (ZERO EXTERNAL LIBRARIES, 100% OFFLINE)
// ============================================================================
function renderBarChartSVG(buckets) {
  const maxVal = Math.max(...buckets.map(b => b.value), 1);
  const w = 360;
  const h = 165;
  const padL = 38;
  const padR = 8;
  const padT = 16;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const slotW = plotW / Math.max(buckets.length, 1);
  const barW = Math.min(26, Math.max(10, slotW * 0.56));

  const gridLines = [0, 0.5, 1].map(frac => {
    const y = padT + plotH * (1 - frac);
    const val = maxVal * frac;
    return `
      <line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="var(--divider)" stroke-width="1"/>
      <text x="${padL - 5}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="9" fill="var(--light)">${frac === 0 ? '0' : formatShortVND(val)}</text>
    `;
  }).join('');

  const bars = buckets.map((b, i) => {
    const bh = (b.value / maxVal) * plotH;
    const cx = padL + slotW * i + slotW / 2;
    const x = cx - barW / 2;
    const y = padT + plotH - bh;
    const rh = Math.max(bh, b.value > 0 ? 4 : 0);
    const delay = Math.min(i * 22, 160);
    return `
      <rect class="bar-grow" style="animation-delay:${delay}ms" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${rh.toFixed(1)}" rx="7" fill="url(#glassBarGrad)"/>
      ${b.value > 0 && buckets.length <= 7 ? `<text x="${cx.toFixed(1)}" y="${Math.max(10, y - 5).toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="700" fill="var(--text-2)">${formatShortVND(b.value)}</text>` : ''}
      <text x="${cx.toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="9" font-weight="600" fill="var(--muted)">${b.label}</text>
    `;
  }).join('');

  const defs = `<defs><linearGradient id="glassBarGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#5AC8FA"/><stop offset="45%" stop-color="#0A84FF"/><stop offset="100%" stop-color="#0055D4"/></linearGradient></defs>`;
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block;height:auto;">${defs}${gridLines}${bars}</svg>`;
}

function renderIncomeLineChartSVG(buckets) {
  const hasData = buckets.some(b => b.value > 0);
  const maxVal = Math.max(...buckets.map(b => b.value), 1);
  const w = 360;
  const h = 165;
  const padL = 38;
  const padR = 12;
  const padT = 18;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const baseY = padT + plotH;
  const slotW = plotW / Math.max(buckets.length, 1);

  const gridLines = [0, 0.5, 1].map(frac => {
    const y = padT + plotH * (1 - frac);
    const val = maxVal * frac;
    const lbl = !hasData ? (frac === 0 ? '0' : '') : (frac === 0 ? '0' : formatShortVND(val));
    return `
      <line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="var(--divider)" stroke-width="1"/>
      ${lbl ? `<text x="${padL - 5}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="9" fill="var(--light)">${lbl}</text>` : ''}
    `;
  }).join('');

  const xLabels = buckets.map((b, i) => {
    const cx = padL + slotW * i + slotW / 2;
    return `<text x="${cx.toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="9" font-weight="600" fill="var(--muted)">${b.label}</text>`;
  }).join('');

  if (!hasData) {
    return `
      <svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block;height:auto;">
        ${gridLines}
        <line x1="${padL}" y1="${baseY.toFixed(1)}" x2="${w - padR}" y2="${baseY.toFixed(1)}" stroke="var(--emerald)" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="4 4"/>
        <text x="${(padL + plotW / 2).toFixed(1)}" y="${(padT + plotH / 2).toFixed(1)}" text-anchor="middle" font-size="11" fill="var(--light)" font-weight="600">Chưa có Thu Nhập trong kỳ này</text>
        ${xLabels}
      </svg>
    `;
  }

  const pts = buckets.map((b, i) => ({
    x: padL + slotW * i + slotW / 2,
    y: baseY - (b.value / maxVal) * plotH,
    value: b.value
  }));

  let linePath = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    if (prev.value === 0 && curr.value === 0) {
      linePath += ` L ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
    } else {
      const midX = (prev.x + curr.x) / 2;
      linePath += ` C ${midX.toFixed(1)} ${prev.y.toFixed(1)}, ${midX.toFixed(1)} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
    }
  }

  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${baseY.toFixed(1)} L ${pts[0].x.toFixed(1)} ${baseY.toFixed(1)} Z`;

  const maxIdx = pts.reduce((best, p, idx) => (p.value > pts[best].value ? idx : best), 0);
  const dotsAndLabels = pts.map((p, i) => {
    const showLabel = p.value > 0 && (buckets.length <= 7 || i === maxIdx);
    const delay = Math.min(120 + i * 24, 340);
    return `
      ${p.value > 0
        ? `<circle class="line-dot" style="animation-delay:${delay}ms" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="var(--card-bg-strong)" stroke="#10B981" stroke-width="2.2"/>`
        : `<circle class="line-dot" style="animation-delay:${delay}ms" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2" fill="#10B981" fill-opacity="0.45"/>`}
      ${showLabel ? `<text x="${p.x.toFixed(1)}" y="${Math.max(11, p.y - 7).toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="700" fill="var(--emerald)">${formatShortVND(p.value)}</text>` : ''}
    `;
  }).join('');

  const defs = `
    <defs>
      <linearGradient id="incomeAreaGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#10B981" stop-opacity="0.30"/>
        <stop offset="100%" stop-color="#10B981" stop-opacity="0.0"/>
      </linearGradient>
      <linearGradient id="incomeLineGrad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#34D399"/>
        <stop offset="55%" stop-color="#10B981"/>
        <stop offset="100%" stop-color="#059669"/>
      </linearGradient>
    </defs>
  `;

  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block;height:auto;">
      ${defs}
      ${gridLines}
      <path class="line-area" d="${areaPath}" fill="url(#incomeAreaGrad)"/>
      <path class="line-draw" pathLength="1" d="${linePath}" fill="none" stroke="url(#incomeLineGrad)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      ${dotsAndLabels}
      ${xLabels}
    </svg>
  `;
}

function renderSavingLineChartSVG(buckets) {
  const vals = buckets.map(b => b.value);
  const minVal = Math.min(...vals);
  const maxVal = Math.max(...vals);
  const hasNonZero = vals.some(v => v !== 0);

  const w = 360;
  const h = 165;
  const padL = 42;
  const padR = 12;
  const padT = 18;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const baseY = padT + plotH;
  const slotW = plotW / Math.max(buckets.length, 1);

  const xLabels = buckets.map((b, i) => {
    const cx = padL + slotW * i + slotW / 2;
    return `<text x="${cx.toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="9" font-weight="600" fill="var(--muted)">${b.label}</text>`;
  }).join('');

  if (!hasNonZero) {
    return `
      <svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block;height:auto;">
        <line x1="${padL}" y1="${baseY.toFixed(1)}" x2="${w - padR}" y2="${baseY.toFixed(1)}" stroke="var(--divider)" stroke-width="1"/>
        <text x="${padL - 5}" y="${(baseY + 3).toFixed(1)}" text-anchor="end" font-size="9" fill="var(--light)">0</text>
        <line x1="${padL}" y1="${baseY.toFixed(1)}" x2="${w - padR}" y2="${baseY.toFixed(1)}" stroke="#8B5CF6" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="4 4"/>
        <text x="${(padL + plotW / 2).toFixed(1)}" y="${(padT + plotH / 2).toFixed(1)}" text-anchor="middle" font-size="11" fill="var(--light)" font-weight="600">Chưa có dữ liệu tiết kiệm trong kỳ này</text>
        ${xLabels}
      </svg>
    `;
  }

  const span = maxVal - minVal;
  let yMin, yMax;
  if (span === 0) {
    if (maxVal > 0) {
      yMin = 0;
      yMax = maxVal * 1.15;
    } else {
      yMin = minVal * 1.15;
      yMax = 0;
    }
  } else {
    const pad = span * 0.22;
    yMin = minVal >= 0 ? Math.max(0, minVal - pad) : minVal - pad;
    yMax = maxVal <= 0 ? Math.min(0, maxVal + pad) : maxVal + pad;
  }
  const yRange = Math.max(yMax - yMin, 1);
  const fmtAxis = (v) => {
    if (Math.abs(v) < 1) return '0';
    return `${v < 0 ? '-' : ''}${formatShortVND(v)}`;
  };

  const gridLines = [0, 0.5, 1].map(frac => {
    const y = padT + plotH * (1 - frac);
    const val = yMin + yRange * frac;
    return `
      <line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="var(--divider)" stroke-width="1"/>
      <text x="${padL - 5}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="9" fill="var(--light)">${fmtAxis(val)}</text>
    `;
  }).join('');

  const pts = buckets.map((b, i) => ({
    x: padL + slotW * i + slotW / 2,
    y: baseY - ((b.value - yMin) / yRange) * plotH,
    value: b.value
  }));

  let linePath = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const midX = (prev.x + curr.x) / 2;
    linePath += ` C ${midX.toFixed(1)} ${prev.y.toFixed(1)}, ${midX.toFixed(1)} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
  }

  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${baseY.toFixed(1)} L ${pts[0].x.toFixed(1)} ${baseY.toFixed(1)} Z`;

  const minIdx = pts.reduce((best, p, idx) => (p.value < pts[best].value ? idx : best), 0);
  const maxIdx = pts.reduce((best, p, idx) => (p.value > pts[best].value ? idx : best), 0);
  const dotsAndLabels = pts.map((p, i) => {
    const showLabel = buckets.length <= 7 || i === minIdx || i === maxIdx;
    const delay = Math.min(120 + i * 24, 340);
    const valColor = p.value < 0 ? 'var(--rose)' : '#7C3AED';
    const strokeColor = p.value < 0 ? '#E11D48' : '#8B5CF6';
    const lblText = `${p.value < 0 ? '-' : ''}${formatShortVND(p.value)}`;
    return `
      <circle class="line-dot" style="animation-delay:${delay}ms" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.8" fill="var(--card-bg-strong)" stroke="${strokeColor}" stroke-width="2.2"/>
      ${showLabel ? `<text x="${p.x.toFixed(1)}" y="${Math.max(11, p.y - 7).toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="700" fill="${valColor}">${lblText}</text>` : ''}
    `;
  }).join('');

  const defs = `
    <defs>
      <linearGradient id="savingAreaGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#8B5CF6" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="#8B5CF6" stop-opacity="0.0"/>
      </linearGradient>
      <linearGradient id="savingLineGrad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#A78BFA"/>
        <stop offset="55%" stop-color="#8B5CF6"/>
        <stop offset="100%" stop-color="#6D28D9"/>
      </linearGradient>
    </defs>
  `;

  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block;height:auto;">
      ${defs}
      ${gridLines}
      <path class="line-area" d="${areaPath}" fill="url(#savingAreaGrad)"/>
      <path class="line-draw" pathLength="1" d="${linePath}" fill="none" stroke="url(#savingLineGrad)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      ${dotsAndLabels}
      ${xLabels}
    </svg>
  `;
}

function renderDonutChartSVG(catRows, totalExp) {
  if (!catRows.length || totalExp <= 0) {
    return '<p style="text-align:center;font-size:12px;color:var(--light);padding:24px 0;">Chưa có dữ liệu chi tiêu</p>';
  }
  const r = 48;
  const cx = 62;
  const cy = 62;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  const segments = catRows.map(row => {
    const dash = (row.amount / totalExp) * circ;
    const seg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${row.cat.color}" stroke-width="20" stroke-dasharray="${dash.toFixed(2)} ${(circ - dash).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>`;
    offset += dash;
    return seg;
  }).join('');

  const legend = catRows.slice(0, 6).map(row => `
    <div class="legend-item">
      <div class="legend-left">
        <span class="legend-dot" style="background:${row.cat.color}"></span>
        <span class="truncate" style="color:var(--text-2);font-weight:600;">${escapeHtml(row.cat.name)}</span>
      </div>
      <span class="tabular-nums" style="color:var(--text);font-weight:700;flex-shrink:0;">${row.pct.toFixed(0)}%</span>
    </div>
  `).join('');

  return `
    <div class="donut-wrap">
      <svg viewBox="0 0 124 124" width="124" height="124" style="flex-shrink:0;">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--track-bg)" stroke-width="20"/>
        ${segments}
        <text x="${cx}" y="${cy - 3}" text-anchor="middle" font-size="9" fill="var(--muted)" font-weight="600">Tổng chi</text>
        <text x="${cx}" y="${cy + 11}" text-anchor="middle" font-size="11.5" fill="var(--text)" font-weight="800">${formatShortVND(totalExp)}</text>
      </svg>
      <div class="donut-legend">${legend}</div>
    </div>
  `;
}

// ============================================================================
// 5. TOAST & MODAL
// ============================================================================
let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = '';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
}

let modalCloseTimer = null;
function openModal(html) {
  clearTimeout(modalCloseTimer);
  const root = document.getElementById('modal-root');
  const card = document.getElementById('modal-card');
  const wasOpen = !root.classList.contains('hidden') && !root.classList.contains('closing');
  root.classList.remove('closing', 'hidden');
  card.innerHTML = html;
  if (wasOpen) {
    card.classList.remove('modal-swap');
    void card.offsetWidth;
    card.classList.add('modal-swap');
  }
}

function closeModal() {
  const root = document.getElementById('modal-root');
  if (root.classList.contains('hidden')) return;
  root.classList.add('closing');
  clearTimeout(modalCloseTimer);
  modalCloseTimer = setTimeout(() => {
    root.classList.add('hidden');
    root.classList.remove('closing');
    const card = document.getElementById('modal-card');
    card.classList.remove('modal-swap');
    card.innerHTML = '';
  }, 165);
}

document.getElementById('modal-root').addEventListener('click', (e) => {
  if (e.target.id === 'modal-root') closeModal();
});

// ============================================================================
// 6. VIEWS
// ============================================================================
let lastRenderedTab = null;
function render() {
  const main = document.getElementById('main-content');
  const titleEl = document.getElementById('header-title');
  const subtitleEl = document.getElementById('header-subtitle');
  const tabChanged = lastRenderedTab !== state.activeTab;
  lastRenderedTab = state.activeTab;

  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === state.activeTab);
  });

  const dueCount = getDueRecurringItems().length;
  document.getElementById('recurring-badge').classList.toggle('hidden', dueCount === 0);

  let html = '';
  if (state.activeTab === 'home') {
    subtitleEl.textContent = 'Tài Chính Cá Nhân';
    titleEl.textContent = 'Tổng quan';
    html = renderHomeView();
  } else if (state.activeTab === 'reports') {
    subtitleEl.textContent = 'Báo cáo & Biểu đồ';
    titleEl.textContent = 'Thống kê chi tiêu';
    html = renderReportsView();
  } else if (state.activeTab === 'recurring') {
    subtitleEl.textContent = 'Tự động hàng tháng';
    titleEl.textContent = 'Chi phí định kỳ';
    html = renderRecurringView();
  } else if (state.activeTab === 'pockets') {
    subtitleEl.textContent = 'Phân bổ ngân quỹ';
    titleEl.textContent = 'Các túi tiền';
    html = renderPocketsView();
  }

  main.innerHTML = `<div class="${tabChanged ? 'view-enter' : ''}">${html}</div>`;
  if (tabChanged) main.scrollTop = 0;
}

function renderHomeView() {
  const totalBal = getTotalBalance();
  const includedIds = getIncludedPocketIds();
  const includedSet = new Set(includedIds);
  const selectedBal = getSelectedTotalBalance();
  const isCustomScope = isCustomBalanceScope();

  const { start, end } = getPeriodBounds('month', 0);
  const monthExpenses = filterTransactionsByRange(start, end, 'expense').reduce((s, t) => s + t.amount, 0);
  const todayExp = filterTransactionsByRange(new Date(), new Date(), 'expense').reduce((s, t) => s + t.amount, 0);

  const dueItems = getDueRecurringItems();
  const dueBanner = dueItems.length > 0 ? `
    <div class="due-banner">
      <div class="due-left">
        <span class="due-icon">🔔</span>
        <div style="min-width:0;">
          <p class="due-title">Có ${dueItems.length} khoản định kỳ đến hạn</p>
          <p class="due-sub truncate">${dueItems.map(i => escapeHtml(i.title)).join(', ')}</p>
        </div>
      </div>
      <button type="button" class="btn-amber" onclick="applyAllDueRecurring()">Ghi ngay</button>
    </div>
  ` : '';

  const pocketsHTML = state.pockets.map(p => {
    const bal = getPocketBalance(p.id);
    const isSelected = state.selectedPocketFilter === p.id;
    const isExcluded = isCustomScope && !includedSet.has(p.id);
    return `
      <button type="button" class="pocket-mini ${isSelected ? 'selected' : ''}" onclick="togglePocketFilter('${p.id}')">
        <div class="pocket-mini-top">
          <span class="emoji-badge" style="background:${p.soft}">${p.icon}</span>
          ${isExcluded
            ? '<span class="pocket-mini-excl">Ngoài tổng</span>'
            : `<span class="dot" style="background:${p.color}"></span>`}
        </div>
        <p class="pocket-mini-name truncate">${escapeHtml(p.name)}</p>
        <p class="pocket-mini-bal tabular-nums">${formatVND(bal)}</p>
      </button>
    `;
  }).join('');

  const filteredTx = state.transactions
    .filter(tx => state.selectedPocketFilter === 'all' || tx.pocketId === state.selectedPocketFilter || tx.toPocketId === state.selectedPocketFilter)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
    .slice(0, 25);

  const txListHTML = filteredTx.length === 0
    ? '<div class="ios-card" style="padding:28px;text-align:center;font-size:13px;color:var(--light);">Chưa có giao dịch nào trong túi này.</div>'
    : renderGroupedTransactions(filteredTx);

  return `
    <section class="hero-card">
      <div class="hero-top">
        <span class="hero-label truncate">${isCustomScope ? `Tổng số dư (${includedIds.length}/${state.pockets.length} túi)` : 'Tổng số dư các túi'}</span>
        <div class="hero-actions">
          <button type="button" class="hero-chip" onclick="openBalanceScopeModal()">⚙ Chọn túi</button>
          <button type="button" class="hero-chip" onclick="openQuickAddModal('transfer')">⇄ Chuyển</button>
        </div>
      </div>
      <p class="hero-balance tabular-nums">${formatVND(selectedBal)}</p>
      <button type="button" class="hero-all-total" onclick="openBalanceScopeModal()">
        <span>Toàn bộ tài khoản (${state.pockets.length} túi):</span>
        <strong class="tabular-nums">${formatVND(totalBal)}</strong>
      </button>
      <div class="hero-stats">
        <div>
          <p class="hero-stat-label">Chi hôm nay</p>
          <p class="hero-stat-val tabular-nums">${formatVND(todayExp)}</p>
        </div>
        <div>
          <p class="hero-stat-label">Chi tháng này</p>
          <p class="hero-stat-val tabular-nums">${formatVND(monthExpenses)}</p>
        </div>
      </div>
    </section>

    ${dueBanner}

    <section>
      <div class="section-head">
        <h2 class="section-title">Túi tiền của bạn</h2>
        ${state.selectedPocketFilter !== 'all'
          ? '<button type="button" class="link-btn" onclick="togglePocketFilter(\'all\')">Xem tất cả</button>'
          : '<button type="button" class="link-btn" onclick="switchTab(\'pockets\')">Quản lý túi</button>'}
      </div>
      <div class="pockets-strip">${pocketsHTML}</div>
    </section>

    <section>
      <div class="section-head">
        <h2 class="section-title">Giao dịch gần đây ${state.selectedPocketFilter !== 'all' ? `<span style="font-size:12px;font-weight:500;color:var(--muted);">(${escapeHtml(getPocketName(state.selectedPocketFilter))})</span>` : ''}</h2>
        <button type="button" class="link-btn" onclick="switchTab('reports')">Xem báo cáo</button>
      </div>
      ${txListHTML}
    </section>
  `;
}

function renderGroupedTransactions(txs) {
  const groups = {};
  for (const tx of txs) {
    if (!groups[tx.date]) groups[tx.date] = [];
    groups[tx.date].push(tx);
  }
  return Object.entries(groups).map(([date, list]) => {
    const daySum = list.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const rows = list.map(tx => {
      const pocket = state.pockets.find(p => p.id === tx.pocketId);
      let title = '';
      let sub = pocket ? `${pocket.icon} ${pocket.name}` : '';
      let amountText = '';
      let amountClass = '';
      let iconHtml = '';

      if (tx.type === 'income') {
        const incCat = getCategoryById(tx.categoryId, 'income');
        amountText = `+${formatVND(tx.amount)}`;
        amountClass = 'text-emerald';
        title = tx.note || incCat.name;
        sub = `${sub}${sub ? ' • ' : ''}${incCat.name}`;
        iconHtml = `<span class="emoji-badge-lg" style="background:${incCat.bg}">${incCat.icon}</span>`;
      } else if (tx.type === 'transfer') {
        const toPocket = state.pockets.find(p => p.id === tx.toPocketId);
        amountText = formatVND(tx.amount);
        amountClass = 'text-blue';
        title = tx.note || 'Chuyển giữa các túi';
        sub = `${pocket ? pocket.name : '?'} → ${toPocket ? toPocket.name : '?'}`;
        iconHtml = '<span class="emoji-badge-lg" style="background:var(--pill-blue-bg);color:var(--blue);">⇄</span>';
      } else {
        const expCat = getCategoryById(tx.categoryId, 'expense');
        amountText = `-${formatVND(tx.amount)}`;
        title = tx.note || expCat.name;
        sub = `${sub}${sub ? ' • ' : ''}${expCat.name}`;
        iconHtml = `<span class="emoji-badge-lg" style="background:${expCat.bg}">${expCat.icon}</span>`;
      }

      return `
        <div class="tx-row" onclick="openTransactionDetail('${tx.id}')">
          <div class="tx-left">
            ${iconHtml}
            <div style="min-width:0;">
              <p class="tx-title truncate">${escapeHtml(title)}</p>
              <p class="tx-sub truncate">${escapeHtml(sub)}</p>
            </div>
          </div>
          <p class="tx-amt tabular-nums ${amountClass}">${amountText}</p>
        </div>
      `;
    }).join('');

    return `
      <div class="tx-group">
        <div class="tx-group-head">
          <span>${formatDateVN(date)}</span>
          ${daySum > 0 ? `<span class="tabular-nums" style="color:var(--light);">Chi: ${formatVND(daySum)}</span>` : ''}
        </div>
        <div class="ios-card" style="overflow:hidden;">${rows}</div>
      </div>
    `;
  }).join('');
}

function buildCategoryBreakdown(txList, kind, totalAmt) {
  const map = {};
  for (const tx of txList) {
    const resolvedCat = getCategoryById(tx.categoryId, kind);
    if (!map[resolvedCat.id]) map[resolvedCat.id] = { cat: resolvedCat, amount: 0, count: 0 };
    map[resolvedCat.id].amount += tx.amount;
    map[resolvedCat.id].count += 1;
  }
  return Object.values(map)
    .map(data => ({ ...data, pct: totalAmt > 0 ? (data.amount / totalAmt) * 100 : 0 }))
    .sort((a, b) => b.amount - a.amount);
}

function renderCategoryReportTable(rows, kind, emptyMsg) {
  if (rows.length === 0) {
    return `<div style="padding:22px;text-align:center;font-size:12px;color:var(--light);">${emptyMsg}</div>`;
  }
  return `
    <table class="report-table">
      <thead>
        <tr>
          <th class="col-cat">Danh mục</th>
          <th class="col-pct">%</th>
          <th class="col-amt">Số tiền</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map(row => `
          <tr onclick="openCategoryDrill('${row.cat.id}', '${kind}')">
            <td class="col-cat">
              <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                <span class="emoji-badge" style="width:28px;height:28px;font-size:14px;background:${row.cat.bg}">${row.cat.icon}</span>
                <div style="min-width:0;flex:1;">
                  <div class="truncate" style="font-weight:600;color:var(--text);">${escapeHtml(row.cat.name)}</div>
                  <div class="bar-track"><div class="bar-fill" style="width:${row.pct.toFixed(1)}%;background:${row.cat.color};"></div></div>
                </div>
              </div>
            </td>
            <td class="col-pct tabular-nums">${row.pct.toFixed(1)}%</td>
            <td class="col-amt tabular-nums ${kind === 'income' ? 'text-emerald' : ''}">${formatVND(row.amount)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function renderReportsView() {
  const periods = [
    { id: 'day', label: 'Ngày' },
    { id: 'week', label: 'Tuần' },
    { id: 'month', label: 'Tháng' },
    { id: 'quarter', label: 'Quý' },
    { id: 'year', label: 'Năm' }
  ];

  const { start, end, label } = getPeriodBounds(state.reportPeriod, state.reportOffset);
  const expenses = filterTransactionsByRange(start, end, 'expense');
  const incomes = filterTransactionsByRange(start, end, 'income');
  const totalExp = expenses.reduce((s, t) => s + t.amount, 0);
  const totalInc = incomes.reduce((s, t) => s + t.amount, 0);

  // Trend buckets (Expense bar + Income line)
  const buckets = [];
  const incomeBuckets = [];
  if (state.reportPeriod === 'day') {
    for (let i = -6; i <= 0; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const iso = toLocalISO(d);
      const dayLbl = `${d.getDate()}/${d.getMonth() + 1}`;
      const expSum = state.transactions.filter(t => t.type === 'expense' && t.date === iso).reduce((s, t) => s + t.amount, 0);
      const incSum = state.transactions.filter(t => t.type === 'income' && t.date === iso).reduce((s, t) => s + t.amount, 0);
      buckets.push({ label: dayLbl, value: expSum });
      incomeBuckets.push({ label: dayLbl, value: incSum });
    }
  } else if (state.reportPeriod === 'week') {
    const dayNames = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
    for (let i = 0; i < 7; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const iso = toLocalISO(d);
      const expSum = expenses.filter(t => t.date === iso).reduce((s, t) => s + t.amount, 0);
      const incSum = incomes.filter(t => t.date === iso).reduce((s, t) => s + t.amount, 0);
      buckets.push({ label: dayNames[i], value: expSum });
      incomeBuckets.push({ label: dayNames[i], value: incSum });
    }
  } else if (state.reportPeriod === 'month') {
    const daysInMonth = end.getDate();
    for (let w = 0; w < 5; w++) {
      const dStart = w * 7 + 1;
      if (dStart > daysInMonth) break;
      const dEnd = Math.min((w + 1) * 7, daysInMonth);
      const lbl = `${dStart}-${dEnd}`;
      const inWindow = (t) => {
        const dayNum = Number(t.date.split('-')[2]);
        return dayNum >= dStart && dayNum <= dEnd;
      };
      buckets.push({ label: lbl, value: expenses.filter(inWindow).reduce((s, t) => s + t.amount, 0) });
      incomeBuckets.push({ label: lbl, value: incomes.filter(inWindow).reduce((s, t) => s + t.amount, 0) });
    }
  } else if (state.reportPeriod === 'quarter') {
    for (let m = 0; m < 3; m++) {
      const mIdx = start.getMonth() + m;
      const lbl = `Thg ${mIdx + 1}`;
      const expSum = expenses.filter(t => Number(t.date.split('-')[1]) - 1 === mIdx).reduce((s, t) => s + t.amount, 0);
      const incSum = incomes.filter(t => Number(t.date.split('-')[1]) - 1 === mIdx).reduce((s, t) => s + t.amount, 0);
      buckets.push({ label: lbl, value: expSum });
      incomeBuckets.push({ label: lbl, value: incSum });
    }
  } else {
    for (let m = 0; m < 12; m++) {
      const lbl = `T${m + 1}`;
      const expSum = expenses.filter(t => Number(t.date.split('-')[1]) - 1 === m).reduce((s, t) => s + t.amount, 0);
      const incSum = incomes.filter(t => Number(t.date.split('-')[1]) - 1 === m).reduce((s, t) => s + t.amount, 0);
      buckets.push({ label: lbl, value: expSum });
      incomeBuckets.push({ label: lbl, value: incSum });
    }
  }

  const currentBalance = getSelectedTotalBalance();
  const savingBuckets = buckets.map(b => ({ label: b.label, value: currentBalance - b.value }));
  const savingNet = currentBalance - totalExp;

  const catRows = buildCategoryBreakdown(expenses, 'expense', totalExp);
  const incRows = buildCategoryBreakdown(incomes, 'income', totalInc);

  const categoryTableHTML = renderCategoryReportTable(catRows, 'expense', 'Không có khoản chi nào trong kỳ này.');
  const incomeTableHTML = renderCategoryReportTable(incRows, 'income', 'Không có khoản Thu Nhập nào trong kỳ này.');

  const pocketExpMap = {};
  for (const tx of expenses) {
    pocketExpMap[tx.pocketId] = (pocketExpMap[tx.pocketId] || 0) + tx.amount;
  }
  const pocketReportHTML = state.pockets.map(p => {
    const amt = pocketExpMap[p.id] || 0;
    const pct = totalExp > 0 ? (amt / totalExp) * 100 : 0;
    return `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--divider);">
        <div style="display:flex;align-items:center;gap:8px;">
          <span>${p.icon}</span>
          <span style="font-size:12px;font-weight:600;color:var(--text-2);">${escapeHtml(p.name)}</span>
        </div>
        <div class="tabular-nums">
          <span style="font-size:12px;font-weight:700;color:var(--text);">${formatVND(amt)}</span>
          <span style="font-size:10px;color:var(--light);margin-left:4px;">(${pct.toFixed(0)}%)</span>
        </div>
      </div>
    `;
  }).join('');

  return `
    <div class="segmented">
      ${periods.map(p => `<button type="button" class="seg-btn ${state.reportPeriod === p.id ? 'active' : ''}" onclick="setReportPeriod('${p.id}')">${p.label}</button>`).join('')}
    </div>

    <div class="ios-card period-nav">
      <button type="button" class="period-nav-btn" onclick="shiftReportOffset(-1)">‹</button>
      <span class="period-label">${label}</span>
      <button type="button" class="period-nav-btn" onclick="shiftReportOffset(1)" ${state.reportOffset >= 0 ? 'disabled' : ''}>›</button>
    </div>

    <div class="kpi-grid">
      <div class="ios-card kpi-card">
        <p class="kpi-label">Tổng chi tiêu</p>
        <p class="kpi-val text-rose tabular-nums">${formatVND(totalExp)}</p>
        <p class="kpi-sub">${expenses.length} khoản chi</p>
      </div>
      <div class="ios-card kpi-card">
        <p class="kpi-label">Tổng Thu Nhập</p>
        <p class="kpi-val text-emerald tabular-nums">${formatVND(totalInc)}</p>
        <p class="kpi-sub">${incomes.length} khoản thu</p>
      </div>
    </div>

    <div class="ios-card card-pad">
      <div class="card-head-row">
        <h3 class="card-title">Xu hướng chi tiêu</h3>
        <span class="chart-pill pill-blue tabular-nums">${formatShortVND(totalExp)}</span>
      </div>
      ${renderBarChartSVG(buckets)}
    </div>

    <div class="ios-card card-pad">
      <div class="card-head-row">
        <h3 class="card-title">Xu hướng Thu Nhập</h3>
        <span class="chart-pill pill-green tabular-nums">+${formatShortVND(totalInc)}</span>
      </div>
      ${renderIncomeLineChartSVG(incomeBuckets)}
    </div>

    <div class="ios-card card-pad">
      <div class="card-head-row">
        <div>
          <h3 class="card-title">Xu hướng Tiết kiệm</h3>
          <p class="card-sub">Số dư hiện tại (${formatShortVND(currentBalance)}) − Chi tiêu</p>
        </div>
        <span class="chart-pill pill-violet tabular-nums">${savingNet < 0 ? '-' : ''}${formatShortVND(savingNet)}</span>
      </div>
      ${renderSavingLineChartSVG(savingBuckets)}
    </div>

    <div class="ios-card card-pad">
      <h3 class="card-title">Tỷ trọng theo danh mục</h3>
      ${renderDonutChartSVG(catRows, totalExp)}
    </div>

    <div class="ios-card" style="overflow:hidden;margin-bottom:12px;">
      <div style="padding:12px 14px;border-bottom:1px solid var(--divider);display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div>
          <h3 style="margin:0;font-size:13px;font-weight:700;color:var(--text);">Bảng report chi tiêu theo danh mục</h3>
          <span style="font-size:10px;color:var(--light);">Chạm dòng xem chi tiết</span>
        </div>
        <button type="button" class="link-btn" onclick="openCategoryManagerModal(null, 'expense')">Quản lý</button>
      </div>
      ${categoryTableHTML}
    </div>

    <div class="ios-card" style="overflow:hidden;margin-bottom:12px;">
      <div style="padding:12px 14px;border-bottom:1px solid var(--divider);display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div>
          <h3 style="margin:0;font-size:13px;font-weight:700;color:var(--text);">Bảng report Thu Nhập theo danh mục</h3>
          <span style="font-size:10px;color:var(--light);">Chạm dòng xem chi tiết</span>
        </div>
        <button type="button" class="link-btn" onclick="openCategoryManagerModal(null, 'income')">Quản lý</button>
      </div>
      ${incomeTableHTML}
    </div>

    <div class="ios-card card-pad">
      <h3 class="card-title">Chi tiêu theo từng túi tiền</h3>
      ${pocketReportHTML}
    </div>
  `;
}

function renderRecurringView() {
  const now = new Date();
  const curYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const activeTotal = state.recurring.filter(r => r.active).reduce((s, r) => s + Number(r.amount), 0);
  const dueCount = getDueRecurringItems().length;

  const listHTML = state.recurring.length === 0 ? `
    <div class="ios-card" style="padding:28px;text-align:center;">
      <p style="font-size:13px;color:var(--muted);margin:0 0 12px;">Chưa có khoản chi định kỳ hàng tháng nào.</p>
      <button type="button" class="btn-primary-sm" onclick="openRecurringModal()">+ Tạo khoản định kỳ</button>
    </div>
  ` : state.recurring.map(r => {
    const cat = getCategoryById(r.categoryId, 'expense');
    const pocket = state.pockets.find(p => p.id === r.pocketId);
    const appliedThisMonth = r.lastAppliedYM === curYM;
    return `
      <div class="ios-card rec-card ${r.active ? '' : 'inactive'}">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;">
            <span class="emoji-badge-lg" style="background:${cat.bg}">${cat.icon}</span>
            <div style="min-width:0;">
              <p class="truncate" style="margin:0;font-size:14px;font-weight:700;color:var(--text);">${escapeHtml(r.title)}</p>
              <p style="margin:2px 0 0;font-size:11px;color:var(--muted);">Ngày ${r.dayOfMonth} hàng tháng • ${pocket ? `${pocket.icon} ${escapeHtml(pocket.name)}` : 'Chưa gán túi'}</p>
            </div>
          </div>
          <div style="text-align:right;flex-shrink:0;">
            <p class="tabular-nums" style="margin:0;font-size:14px;font-weight:700;color:var(--text);">${formatVND(r.amount)}</p>
            <span class="status-tag ${appliedThisMonth ? 'status-done' : 'status-wait'}">${appliedThisMonth ? 'Đã ghi tháng này' : 'Chờ ghi tháng này'}</span>
          </div>
        </div>
        <div class="rec-footer">
          <div style="display:flex;gap:8px;">
            <button type="button" class="pill-btn ${r.active ? 'pill-slate' : 'pill-blue'}" style="padding:5px 10px;font-size:11px;" onclick="toggleRecurringActive('${r.id}')">${r.active ? 'Đang bật' : 'Đã tắt'}</button>
            <button type="button" class="pill-btn pill-slate" style="padding:5px 10px;font-size:11px;" onclick="openRecurringModal('${r.id}')">Sửa</button>
          </div>
          ${!appliedThisMonth && r.active ? `<button type="button" class="btn-primary-sm" style="padding:6px 11px;font-size:11px;" onclick="applyRecurringItem('${r.id}')">Ghi vào túi ngay</button>` : ''}
        </div>
      </div>
    `;
  }).join('');

  return `
    <div class="ios-card card-pad" style="display:flex;justify-content:space-between;align-items:center;">
      <div>
        <p style="margin:0;font-size:11px;color:var(--light);font-weight:600;">Tổng định kỳ mỗi tháng (đang bật)</p>
        <p class="tabular-nums" style="margin:4px 0 0;font-size:20px;font-weight:800;color:var(--text);">${formatVND(activeTotal)}</p>
      </div>
      <button type="button" class="btn-primary-sm" onclick="openRecurringModal()">+ Thêm mới</button>
    </div>
    ${dueCount > 0 ? `<button type="button" class="btn-amber" style="width:100%;padding:11px;border-radius:16px;margin-bottom:12px;" onclick="applyAllDueRecurring()">Ghi nhận ${dueCount} khoản đến hạn tháng này</button>` : ''}
    <div>${listHTML}</div>
  `;
}

function renderPocketsView() {
  const totalBal = getTotalBalance();
  const cards = state.pockets.map(p => {
    const bal = getPocketBalance(p.id);
    const pct = totalBal > 0 ? Math.max(0, (bal / totalBal) * 100) : 0;
    return `
      <div class="ios-card pocket-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <div style="display:flex;align-items:center;gap:11px;">
            <span class="emoji-badge-lg" style="background:${p.soft}">${p.icon}</span>
            <div>
              <h3 style="margin:0;font-size:14px;font-weight:700;color:var(--text);">${escapeHtml(p.name)}</h3>
              <p style="margin:2px 0 0;font-size:11px;color:var(--light);">Chiếm ${pct.toFixed(1)}% tổng quỹ</p>
            </div>
          </div>
          <p class="tabular-nums ${bal < 0 ? 'text-rose' : ''}" style="margin:0;font-size:15px;font-weight:800;">${formatVND(bal)}</p>
        </div>
        <div class="bar-track" style="width:100%;height:6px;"><div class="bar-fill" style="width:${Math.min(100, pct)}%;background:${p.color};"></div></div>
        <div class="pocket-actions">
          <button type="button" class="pill-btn pill-green" onclick="openQuickAddModal('income', '${p.id}')">+ Thu Nhập</button>
          <button type="button" class="pill-btn pill-rose" onclick="openQuickAddModal('expense', '${p.id}')">- Ghi chi</button>
          <button type="button" class="pill-btn pill-slate" onclick="openPocketModal('${p.id}')">Chỉnh sửa</button>
        </div>
      </div>
    `;
  }).join('');

  return `
    <div class="ios-card card-pad" style="display:flex;justify-content:space-between;align-items:center;">
      <div>
        <p style="margin:0;font-size:11px;color:var(--light);font-weight:600;">Tổng tiền đang phân bổ (${state.pockets.length} túi)</p>
        <p class="tabular-nums" style="margin:4px 0 0;font-size:20px;font-weight:800;color:var(--text);">${formatVND(totalBal)}</p>
      </div>
      <button type="button" class="btn-primary-sm" onclick="openPocketModal()">+ Tạo túi</button>
    </div>
    <button type="button" class="btn-soft-blue" onclick="openQuickAddModal('transfer')">⇄ Chuyển tiền giữa các túi</button>
    <div>${cards}</div>
  `;
}

// ============================================================================
// 7. MODALS & HANDLERS
// ============================================================================
function switchTab(tab) { state.activeTab = tab; render(); }
function togglePocketFilter(id) { state.selectedPocketFilter = state.selectedPocketFilter === id ? 'all' : id; render(); }
function setReportPeriod(period) { state.reportPeriod = period; state.reportOffset = 0; render(); }
function shiftReportOffset(delta) { if (state.reportOffset + delta > 0) return; state.reportOffset += delta; render(); }

function toggleRecurringActive(id) {
  const r = state.recurring.find(item => item.id === id);
  if (!r) return;
  r.active = !r.active;
  saveState();
  render();
}

function captureTxDraft() {
  const typeEl = document.getElementById('tx-type');
  if (!typeEl) return null;
  return {
    editTxId: document.getElementById('tx-edit-id')?.value || '',
    type: typeEl.value || 'expense',
    amount: document.getElementById('tx-amount')?.value || '',
    pocketId: document.getElementById('tx-pocket')?.value || '',
    toPocketId: document.getElementById('tx-to-pocket')?.value || '',
    expenseCategoryId: document.getElementById('tx-category')?.value || '',
    incomeCategoryId: document.getElementById('tx-income-category')?.value || '',
    date: document.getElementById('tx-date')?.value || todayISO(),
    note: document.getElementById('tx-note')?.value || ''
  };
}

function openAddCategoryFromTx(kind = 'expense') {
  pendingTxDraft = captureTxDraft();
  openCategoryModal(null, 'tx', kind);
}

function openCategoryManagerFromTx(kind = 'expense') {
  pendingTxDraft = captureTxDraft();
  openCategoryManagerModal('tx', kind);
}

function openEditTransaction(txId) {
  const tx = state.transactions.find(t => t.id === txId);
  if (!tx) return;
  const draft = {
    editTxId: tx.id,
    type: tx.type || 'expense',
    amount: String(tx.amount),
    pocketId: tx.pocketId || '',
    toPocketId: tx.toPocketId || '',
    expenseCategoryId: tx.type === 'expense' ? tx.categoryId : '',
    incomeCategoryId: tx.type === 'income' ? tx.categoryId : '',
    date: tx.date || todayISO(),
    note: tx.note || ''
  };
  openQuickAddModal(tx.type, tx.pocketId, draft, tx.id);
}

function openQuickAddModal(defaultType = 'expense', defaultPocketId = null, draft = null, editTxId = null) {
  const resolvedEditId = editTxId || (draft && draft.editTxId) || '';
  const editingTx = resolvedEditId ? state.transactions.find(t => t.id === resolvedEditId) : null;
  const isEditing = Boolean(editingTx);
  const activeType = draft ? draft.type : (editingTx ? editingTx.type : defaultType);
  const pocketId = (draft && draft.pocketId) || defaultPocketId || (state.pockets[0] ? state.pockets[0].id : '');
  const otherPocket = state.pockets.find(p => p.id !== pocketId);
  const otherPocketId = (draft && draft.toPocketId) || (otherPocket ? otherPocket.id : pocketId);

  const defaultExpCatId = (draft && draft.expenseCategoryId && state.categories.some(c => c.id === draft.expenseCategoryId))
    ? draft.expenseCategoryId
    : (state.categories[0] ? state.categories[0].id : '');
  const defaultIncCatId = (draft && draft.incomeCategoryId && state.incomeCategories.some(c => c.id === draft.incomeCategoryId))
    ? draft.incomeCategoryId
    : (state.incomeCategories[0] ? state.incomeCategories[0].id : '');

  const pocketOptionsHTML = (selectedId) => state.pockets.map(p => {
    const bal = getPocketBalance(p.id);
    const shortBal = `${bal < 0 ? '-' : ''}${formatShortVND(bal)}`;
    return `<option value="${p.id}" ${p.id === selectedId ? 'selected' : ''}>${p.icon} ${escapeHtml(p.name)} • ${shortBal}</option>`;
  }).join('');

  openModal(`
    <div class="modal-head">
      <h3 class="modal-title">${isEditing ? 'Sửa giao dịch' : 'Ghi giao dịch mới'}</h3>
      <button type="button" class="close-btn" onclick="closeModal()">×</button>
    </div>
    <form id="tx-form" novalidate>
      <input type="hidden" id="tx-edit-id" value="${isEditing ? escapeHtml(editingTx.id) : ''}" />
      <div class="type-switch">
        <button type="button" data-tx-type="expense" class="tx-type-btn">Chi tiêu</button>
        <button type="button" data-tx-type="income" class="tx-type-btn">Thu Nhập</button>
        <button type="button" data-tx-type="transfer" class="tx-type-btn">Chuyển túi</button>
      </div>
      <input type="hidden" id="tx-type" value="${activeType}" />

      <div class="form-group">
        <label class="form-label">Số tiền (VNĐ)</label>
        ${renderAmountBoxHTML('tx-amount', {
          value: draft && draft.amount ? draft.amount : '',
          placeholder: '0 hoặc 45000×2',
          allowNegative: false,
          showQuickChips: true
        })}
      </div>

      <div id="tx-pockets-row" class="form-group">
        <div>
          <label class="form-label" id="lbl-pocket-from">Trừ từ túi</label>
          <select id="tx-pocket" class="form-select">${pocketOptionsHTML(pocketId)}</select>
        </div>
        <div class="hidden" id="wrap-to-pocket">
          <label class="form-label">Đến túi</label>
          <select id="tx-to-pocket" class="form-select">${pocketOptionsHTML(otherPocketId)}</select>
        </div>
      </div>

      <div class="form-group" id="wrap-category">
        <div class="form-label-row">
          <label class="form-label">Danh mục chi tiêu</label>
          <button type="button" class="link-btn" style="font-size:11px;" onclick="openCategoryManagerFromTx('expense')">Quản lý</button>
        </div>
        <div class="cat-grid">
          ${state.categories.map(c => `
            <button type="button" data-exp-cat="${c.id}" class="cat-pick ${c.id === defaultExpCatId ? 'active' : ''}" onclick="selectTxCategory('${c.id}', 'expense')">
              <div style="font-size:17px;line-height:1.15;">${c.icon}</div>
              <div class="truncate" style="font-size:10px;font-weight:600;color:var(--text-2);margin-top:2px;">${escapeHtml(c.name)}</div>
            </button>
          `).join('')}
          <button type="button" class="cat-pick cat-pick-add" onclick="openAddCategoryFromTx('expense')">
            <div style="font-size:17px;line-height:1.15;font-weight:700;">+</div>
            <div class="truncate" style="font-size:10px;font-weight:700;margin-top:2px;">Thêm</div>
          </button>
        </div>
        <input type="hidden" id="tx-category" value="${defaultExpCatId}" />
      </div>

      <div class="form-group hidden" id="wrap-income-category">
        <div class="form-label-row">
          <label class="form-label">Danh mục Thu Nhập</label>
          <button type="button" class="link-btn" style="font-size:11px;" onclick="openCategoryManagerFromTx('income')">Quản lý</button>
        </div>
        <div class="cat-grid">
          ${state.incomeCategories.map(c => `
            <button type="button" data-inc-cat="${c.id}" class="cat-pick ${c.id === defaultIncCatId ? 'active' : ''}" onclick="selectTxCategory('${c.id}', 'income')">
              <div style="font-size:17px;line-height:1.15;">${c.icon}</div>
              <div class="truncate" style="font-size:10px;font-weight:600;color:var(--text-2);margin-top:2px;">${escapeHtml(c.name)}</div>
            </button>
          `).join('')}
          <button type="button" class="cat-pick cat-pick-add" onclick="openAddCategoryFromTx('income')">
            <div style="font-size:17px;line-height:1.15;font-weight:700;">+</div>
            <div class="truncate" style="font-size:10px;font-weight:700;margin-top:2px;">Thêm</div>
          </button>
        </div>
        <input type="hidden" id="tx-income-category" value="${defaultIncCatId}" />
      </div>

      <div class="form-grid-date-note form-group">
        <div>
          <label class="form-label">Ngày</label>
          <input type="date" id="tx-date" class="form-input" value="${draft && draft.date ? draft.date : todayISO()}" required />
        </div>
        <div>
          <label class="form-label">Ghi chú</label>
          <input type="text" id="tx-note" class="form-input" placeholder="VD: Ăn trưa, Lương..." value="${draft && draft.note ? escapeHtml(draft.note) : ''}" />
        </div>
      </div>

      <button type="submit" class="btn-primary">${isEditing ? 'Cập nhật giao dịch' : 'Lưu giao dịch'}</button>
      ${isEditing ? `<button type="button" class="btn-danger" onclick="deleteTransaction('${escapeHtml(editingTx.id)}')">Xóa giao dịch này</button>` : ''}
    </form>
  `);

  const setTypeUI = (type) => {
    document.getElementById('tx-type').value = type;
    document.querySelectorAll('.tx-type-btn').forEach(b => b.classList.toggle('active', b.dataset.txType === type));
    document.getElementById('tx-pockets-row').classList.toggle('form-grid-2', type === 'transfer');
    document.getElementById('wrap-to-pocket').classList.toggle('hidden', type !== 'transfer');
    document.getElementById('wrap-category').classList.toggle('hidden', type !== 'expense');
    document.getElementById('wrap-income-category').classList.toggle('hidden', type !== 'income');
    document.getElementById('lbl-pocket-from').textContent = type === 'transfer' ? 'Từ túi' : (type === 'income' ? 'Thu nhập vào túi' : 'Trừ từ túi');
  };

  document.querySelectorAll('.tx-type-btn').forEach(b => b.addEventListener('click', () => setTypeUI(b.dataset.txType)));
  setTypeUI(activeType);
  updateAmountPreview('tx-amount', false);

  document.getElementById('tx-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const type = document.getElementById('tx-type').value;
    const parsed = evalAmountExpression(document.getElementById('tx-amount').value);
    const pkId = document.getElementById('tx-pocket').value;
    const toPkId = document.getElementById('tx-to-pocket').value;
    const expCatId = document.getElementById('tx-category').value;
    const incCatId = document.getElementById('tx-income-category').value;
    const date = document.getElementById('tx-date').value || todayISO();
    const note = document.getElementById('tx-note').value.trim();

    if (!parsed.ok || parsed.value <= 0) {
      updateAmountPreview('tx-amount', false);
      return showToast(parsed.ok ? 'Số tiền phải lớn hơn 0' : (parsed.error || 'Vui lòng nhập số tiền hợp lệ'));
    }
    if (type === 'transfer' && pkId === toPkId) return showToast('Hãy chọn 2 túi khác nhau');

    const chosenCat = type === 'expense'
      ? expCatId
      : (type === 'income' ? incCatId : (state.categories[state.categories.length - 1]?.id || 'other'));

    if (isEditing && editingTx) {
      editingTx.type = type;
      editingTx.amount = parsed.value;
      editingTx.pocketId = pkId;
      editingTx.toPocketId = type === 'transfer' ? toPkId : null;
      editingTx.categoryId = chosenCat;
      editingTx.date = date;
      editingTx.note = note;
    } else {
      state.transactions.unshift({
        id: uid('tx'),
        type,
        amount: parsed.value,
        pocketId: pkId,
        toPocketId: type === 'transfer' ? toPkId : null,
        categoryId: chosenCat,
        date,
        note
      });
    }
    pendingTxDraft = null;
    saveState();
    closeModal();
    showToast(isEditing ? 'Đã cập nhật giao dịch' : 'Đã lưu giao dịch');
    render();
  });
}

function addQuickAmount(val) {
  const input = document.getElementById('tx-amount');
  if (!input) return;
  const trimmed = input.value.trim();
  if (!trimmed) {
    input.value = String(val);
  } else if (/[+\-−*×/÷(]$/.test(trimmed)) {
    input.value = `${trimmed}${val}`;
  } else {
    const parsed = evalAmountExpression(trimmed);
    if (parsed.ok) {
      input.value = String(Math.max(0, parsed.value + val));
    } else {
      input.value = `${trimmed}+${val}`;
    }
  }
  updateAmountPreview('tx-amount', false);
}

function selectTxCategory(catId, kind = 'expense') {
  if (kind === 'income') {
    document.getElementById('tx-income-category').value = catId;
    document.querySelectorAll('[data-inc-cat]').forEach(btn => btn.classList.toggle('active', btn.dataset.incCat === catId));
  } else {
    document.getElementById('tx-category').value = catId;
    document.querySelectorAll('[data-exp-cat]').forEach(btn => btn.classList.toggle('active', btn.dataset.expCat === catId));
  }
}

function openTransactionDetail(txId) {
  const tx = state.transactions.find(t => t.id === txId);
  if (!tx) return;
  const isIncome = tx.type === 'income';
  const isExpense = tx.type === 'expense';
  const cat = isIncome
    ? getCategoryById(tx.categoryId, 'income')
    : getCategoryById(tx.categoryId, 'expense');
  const subtitle = isExpense
    ? `${cat.icon} ${escapeHtml(cat.name)}`
    : (isIncome ? `Thu Nhập • ${cat.icon} ${escapeHtml(cat.name)}` : 'Chuyển túi');

  openModal(`
    <div class="modal-head">
      <h3 class="modal-title">Chi tiết giao dịch</h3>
      <button type="button" class="close-btn" onclick="closeModal()">×</button>
    </div>
    <div style="background:var(--surface-soft);border:1px solid var(--divider);border-radius:20px;padding:18px;text-align:center;margin-bottom:14px;">
      <p style="margin:0 0 4px;font-size:12px;color:var(--muted);">${subtitle}</p>
      <p class="tabular-nums ${isIncome ? 'text-emerald' : ''}" style="margin:0;font-size:24px;font-weight:800;">
        ${isExpense ? '-' : (isIncome ? '+' : '')}${formatVND(tx.amount)}
      </p>
    </div>
    <div style="font-size:13px;">
      <div style="display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid var(--divider);"><span style="color:var(--muted);">Ngày</span><strong>${formatDateVN(tx.date)}</strong></div>
      <div style="display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid var(--divider);"><span style="color:var(--muted);">Túi tiền</span><strong>${escapeHtml(getPocketName(tx.pocketId))}${tx.toPocketId ? ` → ${escapeHtml(getPocketName(tx.toPocketId))}` : ''}</strong></div>
      <div style="display:flex;justify-content:space-between;padding:9px 0;"><span style="color:var(--muted);">Ghi chú</span><strong>${escapeHtml(tx.note || '—')}</strong></div>
    </div>
    <button type="button" class="btn-primary" style="margin-top:14px;" onclick="openEditTransaction('${tx.id}')">Sửa giao dịch</button>
    <button type="button" class="btn-danger" onclick="deleteTransaction('${tx.id}')">Xóa giao dịch này</button>
  `);
}

function deleteTransaction(txId) {
  state.transactions = state.transactions.filter(t => t.id !== txId);
  saveState();
  closeModal();
  showToast('Đã xóa giao dịch');
  render();
}

function openCategoryDrill(catId, kind = 'expense') {
  const cat = getCategoryById(catId, kind);
  const { start, end, label } = getPeriodBounds(state.reportPeriod, state.reportOffset);
  const txs = filterTransactionsByRange(start, end, kind)
    .filter(t => getCategoryById(t.categoryId, kind).id === cat.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const total = txs.reduce((s, t) => s + t.amount, 0);

  openModal(`
    <div class="modal-head">
      <div style="display:flex;align-items:center;gap:8px;">
        <span style="font-size:20px;">${cat.icon}</span>
        <div>
          <h3 class="modal-title">${escapeHtml(cat.name)}</h3>
          <p style="margin:2px 0 0;font-size:11px;color:var(--muted);">${label} • Tổng ${formatVND(total)}</p>
        </div>
      </div>
      <button type="button" class="close-btn" onclick="closeModal()">×</button>
    </div>
    <div>
      ${txs.map(t => `
        <div class="drill-row" onclick="openTransactionDetail('${t.id}')">
          <div>
            <p style="margin:0;font-size:12px;font-weight:600;color:var(--text);">${escapeHtml(t.note || cat.name)}</p>
            <p style="margin:2px 0 0;font-size:11px;color:var(--light);">${formatDateVN(t.date)} • ${escapeHtml(getPocketName(t.pocketId))}</p>
          </div>
          <p class="tabular-nums ${kind === 'income' ? 'text-emerald' : ''}" style="margin:0;font-size:12px;font-weight:700;">${kind === 'income' ? '+' : ''}${formatVND(t.amount)}</p>
        </div>
      `).join('')}
    </div>
  `);
}

// ============================================================================
// 8. CATEGORY MANAGEMENT (EXPENSE + INCOME: ADD / EDIT / DELETE)
// ============================================================================
function openCategoryManagerModal(returnTarget = null, kind = 'expense') {
  const activeKind = kind === 'income' ? 'income' : 'expense';
  const list = getCategoryList(activeKind);
  const retCtx = returnTarget === 'tx' ? 'manager-tx' : 'manager';
  const retArg = returnTarget === 'tx' ? "'tx'" : 'null';

  const rowsHTML = list.map(c => {
    const usage = countCategoryUsage(c.id, activeKind);
    const subParts = [];
    if (usage.txCount > 0) subParts.push(`${usage.txCount} giao dịch`);
    if (usage.recCount > 0) subParts.push(`${usage.recCount} định kỳ`);
    const subText = subParts.length > 0 ? subParts.join(' • ') : 'Chưa có giao dịch';

    return `
      <div class="cat-mgr-row">
        <div class="cat-mgr-left">
          <span class="emoji-badge" style="background:${c.bg}">${c.icon}</span>
          <div style="min-width:0;">
            <p class="truncate" style="margin:0;font-size:13.5px;font-weight:700;color:var(--text);">${escapeHtml(c.name)}</p>
            <p style="margin:2px 0 0;font-size:11px;color:var(--muted);">${subText}</p>
          </div>
        </div>
        <div class="cat-mgr-actions">
          <button type="button" class="cat-mgr-btn pill-slate" onclick="openCategoryModal('${c.id}', '${retCtx}', '${activeKind}')">Sửa</button>
          ${list.length > 1 ? `<button type="button" class="cat-mgr-btn pill-rose" onclick="openDeleteCategoryModal('${c.id}', '${retCtx}', '${activeKind}')">Xóa</button>` : ''}
        </div>
      </div>
    `;
  }).join('');

  const closeAction = returnTarget === 'tx' ? 'returnToPendingTx()' : 'closeModal()';

  openModal(`
    <div class="modal-head">
      <div>
        <h3 class="modal-title">Quản lý danh mục</h3>
        <p style="margin:2px 0 0;font-size:11px;color:var(--muted);">${activeKind === 'income' ? `${state.incomeCategories.length} danh mục Thu Nhập` : `${state.categories.length} danh mục Chi tiêu`}</p>
      </div>
      <button type="button" class="close-btn" onclick="${closeAction}">×</button>
    </div>

    <div class="cat-kind-switch">
      <button type="button" class="tx-type-btn ${activeKind === 'expense' ? 'active' : ''}" onclick="openCategoryManagerModal(${retArg}, 'expense')">Chi tiêu (${state.categories.length})</button>
      <button type="button" class="tx-type-btn ${activeKind === 'income' ? 'active' : ''}" onclick="openCategoryManagerModal(${retArg}, 'income')">Thu Nhập (${state.incomeCategories.length})</button>
    </div>

    <button type="button" class="btn-soft-blue" onclick="openCategoryModal(null, '${retCtx}', '${activeKind}')">+ Thêm danh mục ${activeKind === 'income' ? 'Thu Nhập' : 'Chi tiêu'}</button>
    <div class="cat-mgr-list">${rowsHTML}</div>
    ${returnTarget === 'tx' ? '<button type="button" class="btn-primary" onclick="returnToPendingTx()">Quay lại ghi giao dịch</button>' : ''}
  `);
}

function returnToPendingTx(selectedCatId = null, kind = null) {
  const draft = pendingTxDraft ? { ...pendingTxDraft } : { type: kind || 'expense' };
  if (selectedCatId) {
    if (kind === 'income') {
      draft.incomeCategoryId = selectedCatId;
      draft.type = 'income';
    } else {
      draft.expenseCategoryId = selectedCatId;
      draft.type = 'expense';
    }
  }
  pendingTxDraft = null;
  openQuickAddModal(draft.type || 'expense', draft.pocketId || null, draft, draft.editTxId || null);
}

function openCategoryModal(catId = null, returnContext = 'manager', kind = 'expense') {
  const activeKind = kind === 'income' ? 'income' : 'expense';
  const list = getCategoryList(activeKind);
  const icons = activeKind === 'income' ? INCOME_CATEGORY_ICONS : CATEGORY_ICONS;
  const existing = catId ? list.find(c => c.id === catId) : null;
  const defaultColorObj = activeKind === 'income' ? CATEGORY_COLORS[7] : CATEGORY_COLORS[0];

  const selIcon = existing ? existing.icon : icons[0];
  const selColor = existing ? existing.color : defaultColorObj.hex;
  const selBg = existing ? existing.bg : defaultColorObj.bg;

  const backAction = returnContext === 'tx'
    ? 'returnToPendingTx()'
    : (returnContext === 'manager-tx'
      ? `openCategoryManagerModal('tx', '${activeKind}')`
      : `openCategoryManagerModal(null, '${activeKind}')`);

  const kindLabel = activeKind === 'income' ? 'Thu Nhập' : 'Chi tiêu';
  const placeholder = activeKind === 'income'
    ? 'VD: Lương chính, Freelance, Cổ tức...'
    : 'VD: Cà phê, Thú cưng, Tiền điện...';

  openModal(`
    <div class="modal-head">
      <h3 class="modal-title">${existing ? `Sửa danh mục ${kindLabel}` : `Thêm danh mục ${kindLabel}`}</h3>
      <button type="button" class="close-btn" onclick="${backAction}">×</button>
    </div>
    <form id="cat-form">
      <div class="form-group">
        <label class="form-label">Tên danh mục</label>
        <input type="text" id="cat-name" class="form-input" required maxlength="40" value="${existing ? escapeHtml(existing.name) : ''}" placeholder="${placeholder}" />
      </div>

      <div class="form-group">
        <label class="form-label">Biểu tượng</label>
        <div class="icon-grid">
          ${icons.map(ic => `<button type="button" data-cat-icon="${ic}" class="pk-icon-btn ${ic === selIcon ? 'active' : ''}" onclick="pickCategoryIcon('${ic}')">${ic}</button>`).join('')}
        </div>
        <div class="emoji-custom-row">
          <span id="cat-icon-preview" class="emoji-preview" style="background:${selBg}">${selIcon}</span>
          <input type="text" id="cat-icon-custom" class="form-input" maxlength="8" value="${escapeHtml(selIcon)}" placeholder="Hoặc nhập emoji bất kỳ từ bàn phím" oninput="syncCustomCategoryIcon(this.value)" />
        </div>
        <input type="hidden" id="cat-icon" value="${escapeHtml(selIcon)}" />
      </div>

      <div class="form-group">
        <label class="form-label">Màu sắc hiển thị</label>
        <div class="color-row">
          ${CATEGORY_COLORS.map(c => `<button type="button" data-cat-color="${c.hex}" class="pk-color-btn ${c.hex === selColor ? 'active' : ''}" style="background:${c.hex}" onclick="pickCategoryColor('${c.hex}', '${c.bg}')"></button>`).join('')}
        </div>
        <input type="hidden" id="cat-color" value="${selColor}" />
        <input type="hidden" id="cat-bg" value="${selBg}" />
      </div>

      <button type="submit" class="btn-primary">${existing ? 'Lưu thay đổi' : 'Thêm danh mục'}</button>
      ${existing && list.length > 1 ? `<button type="button" class="btn-danger" onclick="openDeleteCategoryModal('${existing.id}', '${returnContext}', '${activeKind}')">Xóa danh mục này</button>` : ''}
    </form>
  `);

  document.getElementById('cat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('cat-name').value.trim();
    const customIcon = document.getElementById('cat-icon-custom').value.trim();
    const icon = customIcon || document.getElementById('cat-icon').value || '🏷️';
    const color = document.getElementById('cat-color').value || defaultColorObj.hex;
    const bg = document.getElementById('cat-bg').value || defaultColorObj.bg;

    if (!name) return showToast('Vui lòng nhập tên danh mục');

    let savedId = null;
    if (existing) {
      Object.assign(existing, { name, icon, color, bg });
      savedId = existing.id;
    } else {
      savedId = uid(activeKind === 'income' ? 'inc' : 'cat');
      list.push({ id: savedId, name, icon, color, bg });
    }
    saveState();
    render();
    showToast(existing ? `Đã cập nhật "${name}"` : `Đã thêm danh mục "${name}"`);

    if (returnContext === 'tx') {
      returnToPendingTx(savedId, activeKind);
    } else if (returnContext === 'manager-tx') {
      openCategoryManagerModal('tx', activeKind);
    } else {
      openCategoryManagerModal(null, activeKind);
    }
  });
}

function pickCategoryIcon(ic) {
  const hidden = document.getElementById('cat-icon');
  const custom = document.getElementById('cat-icon-custom');
  const preview = document.getElementById('cat-icon-preview');
  if (hidden) hidden.value = ic;
  if (custom) custom.value = ic;
  if (preview) preview.textContent = ic;
  document.querySelectorAll('[data-cat-icon]').forEach(b => b.classList.toggle('active', b.dataset.catIcon === ic));
}

function syncCustomCategoryIcon(val) {
  const trimmed = String(val || '').trim();
  const display = trimmed || '🏷️';
  const hidden = document.getElementById('cat-icon');
  const preview = document.getElementById('cat-icon-preview');
  if (hidden) hidden.value = display;
  if (preview) preview.textContent = display;
  document.querySelectorAll('[data-cat-icon]').forEach(b => b.classList.toggle('active', b.dataset.catIcon === trimmed));
}

function pickCategoryColor(hex, bg) {
  const colorEl = document.getElementById('cat-color');
  const bgEl = document.getElementById('cat-bg');
  const preview = document.getElementById('cat-icon-preview');
  if (colorEl) colorEl.value = hex;
  if (bgEl) bgEl.value = bg;
  if (preview) preview.style.background = bg;
  document.querySelectorAll('[data-cat-color]').forEach(b => b.classList.toggle('active', b.dataset.catColor === hex));
}

function openDeleteCategoryModal(catId, returnContext = 'manager', kind = 'expense') {
  const activeKind = kind === 'income' ? 'income' : 'expense';
  const list = getCategoryList(activeKind);
  if (list.length <= 1) return showToast('Cần giữ lại ít nhất 1 danh mục');
  const target = list.find(c => c.id === catId);
  if (!target) return;

  const others = list.filter(c => c.id !== catId);
  const preferredId = activeKind === 'income' ? 'inc_other' : 'saving_transfer';
  const defaultFallback = others.find(c => c.id === preferredId) || others[0];
  const usage = countCategoryUsage(catId, activeKind);
  const backAction = returnContext === 'manager-tx'
    ? `openCategoryManagerModal('tx', '${activeKind}')`
    : `openCategoryManagerModal(null, '${activeKind}')`;

  const usageBlock = usage.total > 0 ? `
    <div class="info-box" style="margin-bottom:14px;">
      Danh mục <strong>${target.icon} ${escapeHtml(target.name)}</strong> đang được gắn với <strong>${usage.txCount} giao dịch</strong>${usage.recCount > 0 ? ` và <strong>${usage.recCount} khoản định kỳ</strong>` : ''}. Toàn bộ sẽ được chuyển sang danh mục bên dưới để không mất lịch sử.
    </div>
    <div class="form-group">
      <label class="form-label">Chuyển dữ liệu sang danh mục</label>
      <select id="del-cat-fallback" class="form-select">
        ${others.map(c => `<option value="${c.id}" ${c.id === defaultFallback.id ? 'selected' : ''}>${c.icon} ${escapeHtml(c.name)}</option>`).join('')}
      </select>
    </div>
  ` : `
    <p style="margin:0 0 16px;font-size:13px;line-height:1.5;color:var(--text-2);">
      Bạn có chắc muốn xóa danh mục <strong>${target.icon} ${escapeHtml(target.name)}</strong>?
    </p>
  `;

  openModal(`
    <div class="modal-head">
      <h3 class="modal-title">Xóa danh mục</h3>
      <button type="button" class="close-btn" onclick="${backAction}">×</button>
    </div>
    ${usageBlock}
    <button type="button" class="btn-danger" style="margin-top:0;padding:13px;font-size:13.5px;" onclick="confirmDeleteCategory('${catId}', '${returnContext}', '${activeKind}')">${usage.total > 0 ? 'Chuyển dữ liệu & Xóa' : 'Xóa danh mục'}</button>
    <button type="button" class="pill-btn pill-slate" style="width:100%;margin-top:8px;padding:11px;" onclick="${backAction}">Hủy</button>
  `);
}

function confirmDeleteCategory(catId, returnContext = 'manager', kind = 'expense') {
  const activeKind = kind === 'income' ? 'income' : 'expense';
  const list = getCategoryList(activeKind);
  if (list.length <= 1) return showToast('Cần giữ lại ít nhất 1 danh mục');
  const others = list.filter(c => c.id !== catId);
  const fallbackEl = document.getElementById('del-cat-fallback');
  const fallbackId = (fallbackEl && fallbackEl.value) || (others[0] ? others[0].id : '');

  for (const tx of state.transactions) {
    if (tx.type === activeKind && tx.categoryId === catId) tx.categoryId = fallbackId;
  }
  if (activeKind === 'expense') {
    for (const rec of state.recurring) {
      if (rec.categoryId === catId) rec.categoryId = fallbackId;
    }
    if (pendingTxDraft && pendingTxDraft.expenseCategoryId === catId) {
      pendingTxDraft.expenseCategoryId = fallbackId;
    }
    state.categories = others;
  } else {
    if (pendingTxDraft && pendingTxDraft.incomeCategoryId === catId) {
      pendingTxDraft.incomeCategoryId = fallbackId;
    }
    state.incomeCategories = others;
  }

  saveState();
  render();
  showToast('Đã xóa danh mục');

  if (returnContext === 'manager-tx') {
    openCategoryManagerModal('tx', activeKind);
  } else {
    openCategoryManagerModal(null, activeKind);
  }
}

function openRecurringModal(recId = null) {
  const existing = recId ? state.recurring.find(r => r.id === recId) : null;
  openModal(`
    <div class="modal-head">
      <h3 class="modal-title">${existing ? 'Sửa khoản định kỳ' : 'Thêm chi phí định kỳ'}</h3>
      <button type="button" class="close-btn" onclick="closeModal()">×</button>
    </div>
    <form id="rec-form" novalidate>
      <div class="form-group">
        <label class="form-label">Tên khoản chi</label>
        <input type="text" id="rec-title" class="form-input" required value="${existing ? escapeHtml(existing.title) : ''}" placeholder="VD: Tiền nhà, Học phí bé, iCloud..." />
      </div>
      <div class="form-group">
        <label class="form-label">Số tiền hàng tháng (VNĐ)</label>
        ${renderAmountBoxHTML('rec-amount', {
          value: existing ? String(existing.amount) : '',
          placeholder: '0 hoặc 500000×2',
          allowNegative: false,
          showQuickChips: false
        })}
      </div>
      <div class="form-grid-2 form-group">
        <div>
          <label class="form-label">Ngày ghi (1–28)</label>
          <input type="text" id="rec-day" class="form-input tabular-nums" inputmode="numeric" autocomplete="off" maxlength="2" required value="${existing ? existing.dayOfMonth : 5}" oninput="this.value=this.value.replace(/[^0-9]/g,'').slice(0,2)" />
        </div>
        <div>
          <label class="form-label">Trừ từ túi</label>
          <select id="rec-pocket" class="form-select">
            ${state.pockets.map(p => `<option value="${p.id}" ${existing && existing.pocketId === p.id ? 'selected' : ''}>${p.icon} ${escapeHtml(p.name)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-group">
        <div class="form-label-row">
          <label class="form-label">Danh mục</label>
          <button type="button" class="link-btn" style="font-size:11px;" onclick="openCategoryManagerModal(null, 'expense')">Quản lý</button>
        </div>
        <select id="rec-cat" class="form-select">
          ${state.categories.map(c => `<option value="${c.id}" ${existing && existing.categoryId === c.id ? 'selected' : ''}>${c.icon} ${escapeHtml(c.name)}</option>`).join('')}
        </select>
      </div>
      <button type="submit" class="btn-primary">${existing ? 'Cập nhật' : 'Lưu khoản định kỳ'}</button>
      ${existing ? `<button type="button" class="btn-danger" onclick="deleteRecurring('${existing.id}')">Xóa khoản định kỳ này</button>` : ''}
    </form>
  `);

  updateAmountPreview('rec-amount', false);

  document.getElementById('rec-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('rec-title').value.trim();
    if (!title) return showToast('Vui lòng nhập tên khoản chi');

    const parsed = evalAmountExpression(document.getElementById('rec-amount').value);
    if (!parsed.ok || parsed.value <= 0) {
      updateAmountPreview('rec-amount', false);
      return showToast(parsed.ok ? 'Số tiền phải lớn hơn 0' : (parsed.error || 'Vui lòng nhập số tiền hợp lệ'));
    }
    const amount = parsed.value;
    const rawDay = Number(document.getElementById('rec-day').value);
    if (!rawDay || rawDay < 1 || rawDay > 28) return showToast('Ngày ghi hàng tháng từ 1 đến 28');
    const dayOfMonth = Math.min(28, Math.max(1, rawDay));
    const pocketId = document.getElementById('rec-pocket').value;
    const categoryId = document.getElementById('rec-cat').value;

    if (existing) {
      Object.assign(existing, { title, amount, dayOfMonth, pocketId, categoryId });
    } else {
      state.recurring.push({ id: uid('rec'), title, amount, dayOfMonth, pocketId, categoryId, active: true, lastAppliedYM: '' });
    }
    saveState();
    closeModal();
    showToast(existing ? 'Đã cập nhật khoản định kỳ' : 'Đã thêm khoản định kỳ');
    render();
  });
}

function deleteRecurring(id) {
  state.recurring = state.recurring.filter(r => r.id !== id);
  saveState();
  closeModal();
  showToast('Đã xóa khoản định kỳ');
  render();
}

function openPocketModal(pocketId = null) {
  const existing = pocketId ? state.pockets.find(p => p.id === pocketId) : null;
  const selIcon = existing ? existing.icon : POCKET_ICONS[0];
  const selColor = existing ? existing.color : POCKET_COLORS[0].hex;
  const selSoft = existing ? existing.soft : POCKET_COLORS[0].soft;

  openModal(`
    <div class="modal-head">
      <h3 class="modal-title">${existing ? 'Chỉnh sửa túi tiền' : 'Tạo túi tiền mới'}</h3>
      <button type="button" class="close-btn" onclick="closeModal()">×</button>
    </div>
    <form id="pk-form" novalidate>
      <div class="form-group">
        <label class="form-label">Tên túi tiền</label>
        <input type="text" id="pk-name" class="form-input" required value="${existing ? escapeHtml(existing.name) : ''}" placeholder="VD: Tiền du lịch, Quỹ khẩn cấp..." />
      </div>
      <div class="form-group">
        <label class="form-label">Số dư ban đầu (VNĐ)</label>
        ${renderAmountBoxHTML('pk-init', {
          value: existing ? String(existing.initialBalance) : '0',
          placeholder: '0',
          allowNegative: true,
          showQuickChips: false
        })}
      </div>
      <div class="form-group">
        <label class="form-label">Biểu tượng</label>
        <div class="icon-grid">
          ${POCKET_ICONS.map(ic => `<button type="button" data-pk-icon="${ic}" class="pk-icon-btn ${ic === selIcon ? 'active' : ''}" onclick="pickPocketIcon('${ic}')">${ic}</button>`).join('')}
        </div>
        <div class="emoji-custom-row">
          <span id="pk-icon-preview" class="emoji-preview" style="background:${selSoft}">${selIcon}</span>
          <input type="text" id="pk-icon-custom" class="form-input" maxlength="8" value="${escapeHtml(selIcon)}" placeholder="Hoặc nhập emoji bất kỳ từ bàn phím" oninput="syncCustomPocketIcon(this.value)" />
        </div>
        <input type="hidden" id="pk-icon" value="${escapeHtml(selIcon)}" />
      </div>
      <div class="form-group">
        <label class="form-label">Màu sắc</label>
        <div class="color-row">
          ${POCKET_COLORS.map(c => `<button type="button" data-pk-color="${c.hex}" class="pk-color-btn ${c.hex === selColor ? 'active' : ''}" style="background:${c.hex}" onclick="pickPocketColor('${c.hex}', '${c.soft}')"></button>`).join('')}
        </div>
        <input type="hidden" id="pk-color" value="${selColor}" />
        <input type="hidden" id="pk-soft" value="${selSoft}" />
      </div>
      <button type="submit" class="btn-primary">${existing ? 'Lưu thay đổi' : 'Tạo túi tiền'}</button>
      ${existing && state.pockets.length > 1 ? `<button type="button" class="btn-danger" onclick="deletePocket('${existing.id}')">Xóa túi này</button>` : ''}
    </form>
  `);

  updateAmountPreview('pk-init', true);

  document.getElementById('pk-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('pk-name').value.trim();
    if (!name) return showToast('Vui lòng nhập tên túi tiền');

    const rawInit = document.getElementById('pk-init').value.trim();
    let initialBalance = 0;
    if (rawInit) {
      const parsed = evalAmountExpression(rawInit);
      if (!parsed.ok) {
        updateAmountPreview('pk-init', true);
        return showToast(parsed.error || 'Số dư ban đầu không hợp lệ');
      }
      initialBalance = parsed.value;
    }

    const customIcon = document.getElementById('pk-icon-custom')?.value.trim() || '';
    const icon = customIcon || document.getElementById('pk-icon').value || '💰';
    const color = document.getElementById('pk-color').value;
    const soft = document.getElementById('pk-soft').value;

    if (existing) {
      Object.assign(existing, { name, initialBalance, icon, color, soft });
    } else {
      const newId = uid('pk');
      state.pockets.push({ id: newId, name, initialBalance, icon, color, soft });
      if (Array.isArray(state.includedPocketIds)) {
        state.includedPocketIds.push(newId);
      }
    }
    saveState();
    closeModal();
    showToast(existing ? 'Đã cập nhật túi tiền' : 'Đã tạo túi tiền mới');
    render();
  });
}

function pickPocketIcon(ic) {
  const hidden = document.getElementById('pk-icon');
  const custom = document.getElementById('pk-icon-custom');
  const preview = document.getElementById('pk-icon-preview');
  if (hidden) hidden.value = ic;
  if (custom) custom.value = ic;
  if (preview) preview.textContent = ic;
  document.querySelectorAll('.pk-icon-btn[data-pk-icon]').forEach(b => b.classList.toggle('active', b.dataset.pkIcon === ic));
}

function syncCustomPocketIcon(val) {
  const trimmed = String(val || '').trim();
  const display = trimmed || '💰';
  const hidden = document.getElementById('pk-icon');
  const preview = document.getElementById('pk-icon-preview');
  if (hidden) hidden.value = display;
  if (preview) preview.textContent = display;
  document.querySelectorAll('.pk-icon-btn[data-pk-icon]').forEach(b => b.classList.toggle('active', b.dataset.pkIcon === trimmed));
}

function pickPocketColor(hex, soft) {
  document.getElementById('pk-color').value = hex;
  document.getElementById('pk-soft').value = soft;
  const preview = document.getElementById('pk-icon-preview');
  if (preview) preview.style.background = soft;
  document.querySelectorAll('.pk-color-btn[data-pk-color]').forEach(b => b.classList.toggle('active', b.dataset.pkColor === hex));
}

function deletePocket(id) {
  if (state.pockets.length <= 1) return showToast('Cần giữ lại ít nhất 1 túi tiền');
  state.pockets = state.pockets.filter(p => p.id !== id);
  if (state.selectedPocketFilter === id) state.selectedPocketFilter = 'all';
  if (Array.isArray(state.includedPocketIds)) {
    state.includedPocketIds = state.includedPocketIds.filter(pid => pid !== id);
  }
  saveState();
  closeModal();
  showToast('Đã xóa túi tiền');
  render();
}

function openBalanceScopeModal() {
  const includedSet = new Set(getIncludedPocketIds());
  const totalBal = getTotalBalance();

  const rowsHTML = state.pockets.map(p => {
    const bal = getPocketBalance(p.id);
    const checked = includedSet.has(p.id);
    return `
      <label class="scope-row ${checked ? 'checked' : ''}" data-scope-row="${p.id}">
        <div class="scope-left">
          <input type="checkbox" class="scope-check" data-scope-pk="${p.id}" ${checked ? 'checked' : ''} onchange="refreshBalanceScopePreview()" />
          <span class="emoji-badge" style="background:${p.soft}">${p.icon}</span>
          <div style="min-width:0;">
            <p class="truncate" style="margin:0;font-size:13.5px;font-weight:700;color:var(--text);">${escapeHtml(p.name)}</p>
            <p class="tabular-nums ${bal < 0 ? 'text-rose' : ''}" style="margin:2px 0 0;font-size:11.5px;color:var(--muted);">${formatVND(bal)}</p>
          </div>
        </div>
      </label>
    `;
  }).join('');

  openModal(`
    <div class="modal-head">
      <div>
        <h3 class="modal-title">Tùy chỉnh tổng số dư</h3>
        <p style="margin:2px 0 0;font-size:11px;color:var(--muted);">Chọn các túi tiền muốn cộng vào số dư chính</p>
      </div>
      <button type="button" class="close-btn" onclick="closeModal()">×</button>
    </div>

    <div class="form-label-row" style="margin-bottom:8px;">
      <span class="form-label">Danh sách túi (${state.pockets.length})</span>
      <button type="button" class="link-btn" style="font-size:11.5px;" onclick="selectAllBalanceScope()">Chọn tất cả</button>
    </div>

    <div class="scope-list">${rowsHTML}</div>

    <div class="scope-summary">
      <div class="scope-summary-row">
        <span>Số dư hiển thị (<strong id="scope-count" style="color:var(--text);">0/${state.pockets.length}</strong> túi)</span>
        <strong id="scope-selected-total" class="tabular-nums text-blue" style="font-size:14px;">0 ₫</strong>
      </div>
      <div class="scope-summary-row">
        <span>Toàn bộ tài khoản (${state.pockets.length} túi)</span>
        <span class="tabular-nums" style="font-weight:700;color:var(--text-2);">${formatVND(totalBal)}</span>
      </div>
    </div>

    <button type="button" class="btn-primary" onclick="saveBalanceScope()">Lưu tùy chỉnh</button>
  `);

  refreshBalanceScopePreview();
}

function refreshBalanceScopePreview() {
  const checks = Array.from(document.querySelectorAll('[data-scope-pk]'));
  let sum = 0;
  let count = 0;
  checks.forEach(cb => {
    const id = cb.dataset.scopePk;
    const row = document.querySelector(`[data-scope-row="${id}"]`);
    if (row) row.classList.toggle('checked', cb.checked);
    if (cb.checked) {
      count += 1;
      sum += getPocketBalance(id);
    }
  });
  const countEl = document.getElementById('scope-count');
  const totalEl = document.getElementById('scope-selected-total');
  if (countEl) countEl.textContent = `${count}/${state.pockets.length}`;
  if (totalEl) totalEl.textContent = formatVND(sum);
}

function selectAllBalanceScope() {
  document.querySelectorAll('[data-scope-pk]').forEach(cb => { cb.checked = true; });
  refreshBalanceScopePreview();
}

function saveBalanceScope() {
  const checkedIds = Array.from(document.querySelectorAll('[data-scope-pk]'))
    .filter(cb => cb.checked)
    .map(cb => cb.dataset.scopePk);

  if (checkedIds.length === state.pockets.length) {
    state.includedPocketIds = null;
  } else {
    state.includedPocketIds = checkedIds;
  }
  saveState();
  closeModal();
  showToast(
    state.includedPocketIds === null
      ? 'Đang tính tổng tất cả túi tiền'
      : `Đã chọn ${checkedIds.length}/${state.pockets.length} túi vào tổng số dư`
  );
  render();
}

function openSettingsModal() {
  const lockOn = lockConfig.enabled && Boolean(lockConfig.pinHash);
  const lockBadge = lockOn
    ? `<span class="sec-badge pill-green">${lockConfig.biometricEnabled ? 'Face ID + PIN' : `PIN ${lockConfig.pinLength} số`}</span>`
    : '<span class="sec-badge pill-slate">Đang tắt</span>';

  openModal(`
    <div class="modal-head">
      <h3 class="modal-title">Cài đặt & Dữ liệu</h3>
      <button type="button" class="close-btn" onclick="closeModal()">×</button>
    </div>
    <button type="button" class="settings-btn ${lockOn ? 'pill-green' : 'pill-slate'}" onclick="openSecurityModal()">
      <span>Khóa bảo mật (Passcode & Face ID)</span>
      <span style="display:inline-flex;align-items:center;gap:6px;">${lockBadge}<span>›</span></span>
    </button>
    <button type="button" class="settings-btn pill-blue" onclick="openCategoryManagerModal(null, 'expense')"><span>Quản lý danh mục (${state.categories.length} chi • ${state.incomeCategories.length} thu)</span><span>›</span></button>
    <div class="info-box">
      <strong>Sao lưu chuẩn iPhone:</strong> Bấm sao lưu sẽ mở bảng <strong>Chia sẻ iOS</strong> để bạn chọn <strong>Lưu vào Tệp</strong> (hoặc AirDrop) mà không cần đăng nhập tài khoản.
    </div>
    <button type="button" class="settings-btn pill-green" onclick="exportBackupJSON()"><span>Sao lưu toàn bộ dữ liệu (JSON)</span><span>↗</span></button>
    <button type="button" class="settings-btn pill-blue" onclick="triggerImportJSON()"><span>Khôi phục từ file sao lưu (JSON)</span><span>↑</span></button>
    <button type="button" class="settings-btn pill-slate" onclick="exportCSV()"><span>Xuất bảng chi tiêu ra CSV (Excel)</span><span>↗</span></button>
    <button type="button" class="settings-btn pill-amber" onclick="resetDemoData()"><span>Khôi phục dữ liệu mẫu ban đầu</span><span>↺</span></button>
    <button type="button" class="settings-btn pill-rose" onclick="clearAllData()"><span>Xóa toàn bộ giao dịch (bắt đầu trắng)</span><span>✕</span></button>
  `);
}

async function shareOrDownloadFile(content, filename, mimeType, shareTitle, fallbackToast) {
  const blob = new Blob([content], { type: mimeType });

  try {
    if (typeof File !== 'undefined' && navigator.share && navigator.canShare) {
      const file = new File([blob], filename, { type: mimeType });
      if (navigator.canShare({ files: [file] })) {
        suspendAutoLock(30000);
        try {
          await navigator.share({
            title: shareTitle,
            files: [file]
          });
          showToast('Đã chia sẻ / Lưu file thành công');
          return;
        } finally {
          suspendAutoLock(1500);
        }
      }
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return;
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  showToast(fallbackToast);
}

function exportBackupJSON() {
  const payload = JSON.stringify(getPersistPayload(), null, 2);
  shareOrDownloadFile(
    payload,
    `tai-chinh-ca-nhan-backup-${todayISO()}.json`,
    'application/json',
    'Sao lưu Tài Chính Cá Nhân',
    'Đã tải file sao lưu JSON'
  );
}

function triggerImportJSON() {
  const input = document.getElementById('json-import-input');
  suspendAutoLock(30000);
  input.value = '';
  input.click();
}

document.getElementById('json-import-input').addEventListener('change', (e) => {
  suspendAutoLock(1500);
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || '{}'));
      if (!Array.isArray(parsed.pockets) || parsed.pockets.length === 0) {
        return showToast('File JSON không đúng định dạng Tài Chính Cá Nhân');
      }
      hydrateFromObject(parsed);
      state.selectedPocketFilter = 'all';
      saveState();
      closeModal();
      showToast('Đã khôi phục dữ liệu thành công');
      render();
    } catch (err) {
      showToast('Không thể đọc file sao lưu');
    }
  };
  reader.readAsText(file);
});

function exportCSV() {
  const header = 'Ngay,Loai,SoTien,TuiTien,DanhMuc,GhiChu\n';
  const rows = state.transactions.map(t => {
    const catName = t.type === 'transfer'
      ? 'Chuyển túi'
      : getCategoryById(t.categoryId, t.type === 'income' ? 'income' : 'expense').name;
    const cat = catName.replace(/"/g, '""');
    const pk = getPocketName(t.pocketId).replace(/"/g, '""');
    const note = (t.note || '').replace(/"/g, '""');
    return `${t.date},${t.type},${t.amount},"${pk}","${cat}","${note}"`;
  }).join('\n');

  shareOrDownloadFile(
    '\uFEFF' + header + rows,
    `tai-chinh-ca-nhan-${todayISO()}.csv`,
    'text/csv',
    'Bảng dữ liệu Tài Chính Cá Nhân (CSV)',
    'Đã xuất file CSV'
  );
}

function resetDemoData() {
  seedSampleData();
  closeModal();
  showToast('Đã khôi phục dữ liệu mẫu');
  render();
}

function clearAllData() {
  state.transactions = [];
  state.recurring = [];
  saveState();
  closeModal();
  showToast('Đã xóa sạch giao dịch');
  render();
}

// ============================================================================
// 9. SECURITY LOCK (PASSCODE 4/6 DIGITS + FACE ID / WEBAUTHN PASSKEY)
// ============================================================================
const DEFAULT_LOCK_CONFIG = {
  enabled: false,
  pinLength: 4,
  pinSalt: '',
  pinHash: '',
  biometricEnabled: false,
  credentialId: '',
  autoLockSec: 0
};

let lockConfig = { ...DEFAULT_LOCK_CONFIG };

const lockRuntime = {
  isLocked: false,
  unlockedOnce: false,
  pinBuffer: '',
  errorMsg: '',
  failedAttempts: 0,
  lockoutUntil: 0,
  lockoutTimer: null,
  hiddenAt: 0,
  suspendUntil: 0,
  verifying: false,
  bioBusy: false,
  setupPinLen: 4
};

function suspendAutoLock(ms = 20000) {
  lockRuntime.suspendUntil = Math.max(lockRuntime.suspendUntil, Date.now() + ms);
}

function randomBytes(length) {
  const arr = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < length; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return arr;
}

function randomHex(byteLen = 16) {
  return Array.from(randomBytes(byteLen), b => b.toString(16).padStart(2, '0')).join('');
}

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(b64url) {
  const pad = '='.repeat((4 - (b64url.length % 4)) % 4);
  const b64 = (b64url + pad).replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

function utf8ToBytes(str) {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str);
  }
  const bytes = [];
  for (let i = 0; i < str.length; i++) {
    let code = str.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code < 0xd800 || code >= 0xe000) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    } else {
      i++;
      code = 0x10000 + (((code & 0x3ff) << 10) | (str.charCodeAt(i) & 0x3ff));
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    }
  }
  return new Uint8Array(bytes);
}

function sha256FallbackHex(str) {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;

  const bytes = utf8ToBytes(str);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const msg = new Uint8Array(paddedLen);
  msg.set(bytes);
  msg[bytes.length] = 0x80;
  const dv = new DataView(msg.buffer);
  dv.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  dv.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const w = new Uint32Array(64);
  const rotr = (n, x) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(7, w[i - 15]) ^ rotr(18, w[i - 15]) ^ (w[i - 15] >>> 3);
      const s1 = rotr(17, w[i - 2]) ^ rotr(19, w[i - 2]) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7].map(n => n.toString(16).padStart(8, '0')).join('');
}

async function sha256Hex(str) {
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function') {
    try {
      const digest = await crypto.subtle.digest('SHA-256', utf8ToBytes(str));
      return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
    } catch (e) {}
  }
  return sha256FallbackHex(str);
}

async function hashPin(pin, salt) {
  return sha256Hex(`${salt}:${pin}:vi_tui_tien_lock_v1`);
}

function normalizeLockConfig(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_LOCK_CONFIG };
  const pinLength = Number(raw.pinLength) === 6 ? 6 : 4;
  const autoLockSec = [0, 60, 300].includes(Number(raw.autoLockSec)) ? Number(raw.autoLockSec) : 0;
  const pinHash = typeof raw.pinHash === 'string' ? raw.pinHash : '';
  const pinSalt = typeof raw.pinSalt === 'string' ? raw.pinSalt : '';
  const enabled = Boolean(raw.enabled && pinHash && pinSalt);
  const credentialId = typeof raw.credentialId === 'string' ? raw.credentialId : '';
  const biometricEnabled = Boolean(enabled && raw.biometricEnabled && credentialId);
  return { enabled, pinLength, pinSalt, pinHash, biometricEnabled, credentialId, autoLockSec };
}

function loadLockConfigSync() {
  try {
    const raw = localStorage.getItem(LOCK_STORAGE_KEY);
    if (raw) {
      lockConfig = normalizeLockConfig(JSON.parse(raw));
      return true;
    }
  } catch (e) {}
  lockConfig = { ...DEFAULT_LOCK_CONFIG };
  return false;
}

async function loadLockConfigAsync() {
  const fromIdb = await idbReadKey(IDB_LOCK_KEY);
  if (fromIdb && typeof fromIdb === 'object') {
    const normalized = normalizeLockConfig(fromIdb);
    if (normalized.enabled && !lockConfig.enabled) {
      lockConfig = normalized;
      try { localStorage.setItem(LOCK_STORAGE_KEY, JSON.stringify(lockConfig)); } catch (e) {}
      return true;
    }
  }
  return false;
}

function saveLockConfig() {
  try { localStorage.setItem(LOCK_STORAGE_KEY, JSON.stringify(lockConfig)); } catch (e) {}
  idbWriteKey(IDB_LOCK_KEY, lockConfig);
  syncQuickLockButton();
}

function isBiometricSupportedSync() {
  return typeof window !== 'undefined' &&
    Boolean(window.isSecureContext) &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    Boolean(navigator.credentials);
}

async function checkPlatformBiometric() {
  if (!isBiometricSupportedSync()) return false;
  try {
    if (typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
      return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
    return true;
  } catch (e) {
    return false;
  }
}

function getAutoLockLabel(sec) {
  if (sec === 60) return 'Sau 1 phút';
  if (sec === 300) return 'Sau 5 phút';
  return 'Ngay lập tức';
}

function syncQuickLockButton() {
  const btn = document.getElementById('btn-quick-lock');
  if (!btn) return;
  btn.classList.toggle('hidden', !(lockConfig.enabled && lockConfig.pinHash));
}

function faceIdIconSVG(size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3H5a2 2 0 0 0-2 2v2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M17 21h2a2 2 0 0 0 2-2v-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/><path d="M12 9v3.5a1 1 0 0 1-1 1"/><path d="M9.5 16a3.5 3.5 0 0 0 5 0"/></svg>`;
}

function lockIconSVG(size = 24) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2.5" ry="2.5"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;
}

function updateLockDotsUI(isError = false) {
  const dotsWrap = document.getElementById('lock-pin-dots');
  if (!dotsWrap) return;
  const dots = dotsWrap.querySelectorAll('.pin-dot');
  dots.forEach((dot, idx) => {
    dot.classList.toggle('filled', idx < lockRuntime.pinBuffer.length);
  });
  dotsWrap.classList.toggle('error', isError);
}

function setLockError(msg) {
  lockRuntime.errorMsg = msg || '';
  const el = document.getElementById('lock-error');
  if (el) el.textContent = lockRuntime.errorMsg;
}

function renderLockScreen() {
  const screen = document.getElementById('lock-screen');
  if (!screen) return;
  const canBio = lockConfig.biometricEnabled && Boolean(lockConfig.credentialId) && isBiometricSupportedSync();
  const isLockedOut = Date.now() < lockRuntime.lockoutUntil;
  const dotsHTML = Array.from({ length: lockConfig.pinLength }, (_, idx) =>
    `<span class="pin-dot ${idx < lockRuntime.pinBuffer.length ? 'filled' : ''}"></span>`
  ).join('');

  const keyBtn = (d) => `<button type="button" class="pin-key tabular-nums" ${isLockedOut ? 'disabled' : ''} onclick="pressLockDigit('${d}')">${d}</button>`;
  const leftBottom = canBio
    ? `<button type="button" class="pin-key pin-key-ghost" aria-label="Mở bằng Face ID" onclick="unlockWithBiometric()">${faceIdIconSVG(24)}</button>`
    : '<span aria-hidden="true"></span>';

  screen.innerHTML = `
    <div class="lock-panel">
      <div class="lock-badge">${lockIconSVG(25)}</div>
      <h2 class="lock-title">Tài Chính Cá Nhân</h2>
      <p class="lock-sub">Nhập Passcode ${lockConfig.pinLength} số để mở khóa</p>
      <div id="lock-pin-dots" class="pin-dots">${dotsHTML}</div>
      <p id="lock-error" class="lock-error">${escapeHtml(lockRuntime.errorMsg)}</p>
      ${canBio ? `
        <button type="button" id="btn-lock-bio" class="lock-bio-btn" onclick="unlockWithBiometric()">
          ${faceIdIconSVG(16)}
          <span>Mở bằng Face ID</span>
        </button>
      ` : ''}
      <div class="pin-keypad">
        ${['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(keyBtn).join('')}
        ${leftBottom}
        ${keyBtn('0')}
        <button type="button" class="pin-key pin-key-ghost" aria-label="Xóa một số" ${isLockedOut ? 'disabled' : ''} onclick="pressLockBackspace()">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/><line x1="18" y1="9" x2="12" y2="15"/><line x1="12" y1="9" x2="18" y2="15"/></svg>
        </button>
      </div>
    </div>
  `;
}

function lockApp(manual = false) {
  if (!lockConfig.enabled || !lockConfig.pinHash) return;
  if (manual) closeModal();
  if (document.activeElement && typeof document.activeElement.blur === 'function') {
    document.activeElement.blur();
  }
  lockRuntime.isLocked = true;
  lockRuntime.pinBuffer = '';
  lockRuntime.verifying = false;
  if (Date.now() >= lockRuntime.lockoutUntil) {
    lockRuntime.errorMsg = '';
  }
  document.documentElement.classList.add('app-locked');
  const screen = document.getElementById('lock-screen');
  if (screen) {
    screen.classList.remove('hidden', 'unlocking');
    renderLockScreen();
  }
}

function unlockApp() {
  lockRuntime.isLocked = false;
  lockRuntime.unlockedOnce = true;
  lockRuntime.pinBuffer = '';
  lockRuntime.errorMsg = '';
  lockRuntime.failedAttempts = 0;
  lockRuntime.lockoutUntil = 0;
  lockRuntime.verifying = false;
  clearInterval(lockRuntime.lockoutTimer);
  lockRuntime.lockoutTimer = null;

  document.documentElement.classList.remove('app-locked');
  const screen = document.getElementById('lock-screen');
  if (screen && !screen.classList.contains('hidden')) {
    screen.classList.add('unlocking');
    setTimeout(() => {
      if (!lockRuntime.isLocked) {
        screen.classList.add('hidden');
        screen.classList.remove('unlocking');
        screen.innerHTML = '';
      }
    }, 165);
  }
}

function startLockoutCountdown() {
  clearInterval(lockRuntime.lockoutTimer);
  const tick = () => {
    const leftSec = Math.ceil((lockRuntime.lockoutUntil - Date.now()) / 1000);
    if (leftSec <= 0) {
      clearInterval(lockRuntime.lockoutTimer);
      lockRuntime.lockoutTimer = null;
      lockRuntime.lockoutUntil = 0;
      lockRuntime.failedAttempts = 0;
      lockRuntime.errorMsg = '';
      if (lockRuntime.isLocked) renderLockScreen();
      return;
    }
    setLockError(`Nhập sai quá nhiều lần. Thử lại sau ${leftSec}s`);
  };
  tick();
  lockRuntime.lockoutTimer = setInterval(tick, 1000);
}

function pressLockDigit(digit) {
  if (!lockRuntime.isLocked || lockRuntime.verifying) return;
  if (Date.now() < lockRuntime.lockoutUntil) return;
  if (lockRuntime.pinBuffer.length >= lockConfig.pinLength) return;

  lockRuntime.pinBuffer += String(digit);
  if (lockRuntime.errorMsg) setLockError('');
  updateLockDotsUI(false);

  if (lockRuntime.pinBuffer.length === lockConfig.pinLength) {
    verifyLockPin();
  }
}

function pressLockBackspace() {
  if (!lockRuntime.isLocked || lockRuntime.verifying) return;
  if (Date.now() < lockRuntime.lockoutUntil) return;
  if (!lockRuntime.pinBuffer.length) return;
  lockRuntime.pinBuffer = lockRuntime.pinBuffer.slice(0, -1);
  updateLockDotsUI(false);
}

async function verifyLockPin() {
  lockRuntime.verifying = true;
  const candidate = lockRuntime.pinBuffer;
  const hashed = await hashPin(candidate, lockConfig.pinSalt);
  lockRuntime.verifying = false;

  if (hashed === lockConfig.pinHash) {
    unlockApp();
    return;
  }

  lockRuntime.failedAttempts += 1;
  updateLockDotsUI(true);
  const dotsWrap = document.getElementById('lock-pin-dots');
  if (dotsWrap) {
    dotsWrap.classList.remove('shake');
    void dotsWrap.offsetWidth;
    dotsWrap.classList.add('shake');
  }

  if (lockRuntime.failedAttempts >= 5) {
    lockRuntime.pinBuffer = '';
    lockRuntime.lockoutUntil = Date.now() + 15000;
    renderLockScreen();
    startLockoutCountdown();
    return;
  }

  const remain = 5 - lockRuntime.failedAttempts;
  setLockError(`Passcode không đúng (còn ${remain} lần thử)`);
  setTimeout(() => {
    if (!lockRuntime.isLocked) return;
    lockRuntime.pinBuffer = '';
    updateLockDotsUI(false);
    const dw = document.getElementById('lock-pin-dots');
    if (dw) dw.classList.remove('shake');
  }, 300);
}

async function registerBiometric() {
  if (!isBiometricSupportedSync()) {
    return showToast('Face ID chỉ hoạt động trên HTTPS (sau khi deploy Vercel)');
  }
  const available = await checkPlatformBiometric();
  if (!available) {
    return showToast('Thiết bị này chưa bật Face ID / Touch ID');
  }
  if (lockRuntime.bioBusy) return;
  lockRuntime.bioBusy = true;
  suspendAutoLock(45000);

  try {
    const cred = await navigator.credentials.create({
      publicKey: {
        challenge: randomBytes(32),
        rp: {
          name: 'Tài Chính Cá Nhân',
          id: window.location.hostname
        },
        user: {
          id: randomBytes(16),
          name: 'owner@taichinhcanhan.local',
          displayName: 'Chủ tài khoản'
        },
        pubKeyCredParams: [
          { alg: -7, type: 'public-key' },
          { alg: -257, type: 'public-key' }
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred'
        },
        timeout: 60000,
        attestation: 'none'
      }
    });

    if (!cred || !cred.rawId) {
      showToast('Không thể kích hoạt Face ID');
      return;
    }

    lockConfig.credentialId = bytesToBase64Url(new Uint8Array(cred.rawId));
    lockConfig.biometricEnabled = true;
    saveLockConfig();
    showToast('Đã bật mở khóa bằng Face ID');
    openSecurityModal();
  } catch (err) {
    if (err && (err.name === 'NotAllowedError' || err.name === 'AbortError')) {
      showToast('Đã hủy xác thực Face ID');
    } else {
      showToast('Không thể thiết lập Face ID trên trình duyệt này');
    }
  } finally {
    lockRuntime.bioBusy = false;
    suspendAutoLock(1500);
  }
}

async function unlockWithBiometric() {
  if (!lockRuntime.isLocked || lockRuntime.bioBusy) return;
  if (!lockConfig.biometricEnabled || !lockConfig.credentialId || !isBiometricSupportedSync()) {
    return setLockError('Hãy nhập Passcode để mở khóa');
  }
  lockRuntime.bioBusy = true;
  suspendAutoLock(45000);
  const bioBtn = document.getElementById('btn-lock-bio');
  if (bioBtn) bioBtn.disabled = true;

  try {
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge: randomBytes(32),
        rpId: window.location.hostname,
        allowCredentials: [{
          id: base64UrlToBytes(lockConfig.credentialId),
          type: 'public-key',
          transports: ['internal']
        }],
        userVerification: 'required',
        timeout: 60000
      }
    });

    if (assertion) {
      unlockApp();
    }
  } catch (err) {
    if (lockRuntime.isLocked) {
      setLockError('Chạm Face ID để thử lại hoặc nhập Passcode');
    }
  } finally {
    lockRuntime.bioBusy = false;
    suspendAutoLock(1500);
    const btn = document.getElementById('btn-lock-bio');
    if (btn) btn.disabled = false;
  }
}

function toggleBiometricLock() {
  if (!lockConfig.enabled || !lockConfig.pinHash) {
    return showToast('Hãy thiết lập Passcode trước khi bật Face ID');
  }
  if (lockConfig.biometricEnabled) {
    lockConfig.biometricEnabled = false;
    lockConfig.credentialId = '';
    saveLockConfig();
    showToast('Đã tắt mở khóa bằng Face ID');
    openSecurityModal();
    return;
  }
  registerBiometric();
}

function setAutoLockSec(sec) {
  if (![0, 60, 300].includes(sec)) return;
  lockConfig.autoLockSec = sec;
  saveLockConfig();
  showToast(`Tự động khóa: ${getAutoLockLabel(sec)}`);
  openSecurityModal();
}

function openSecurityModal() {
  const lockOn = lockConfig.enabled && Boolean(lockConfig.pinHash);
  const bioSupported = isBiometricSupportedSync();

  const bodyHTML = lockOn ? `
    <div class="sec-status-card">
      <div class="sec-status-row">
        <span>Khóa Passcode</span>
        <strong class="text-emerald">Đang bật (${lockConfig.pinLength} số)</strong>
      </div>
      <div class="sec-status-row">
        <span>Face ID / Touch ID</span>
        <strong class="${lockConfig.biometricEnabled ? 'text-emerald' : ''}">${lockConfig.biometricEnabled ? 'Đang bật' : (bioSupported ? 'Chưa bật' : 'Cần HTTPS')}</strong>
      </div>
      <div class="sec-status-row">
        <span>Tự động khóa khi rời app</span>
        <strong>${getAutoLockLabel(lockConfig.autoLockSec)}</strong>
      </div>
    </div>

    <div class="form-group">
      <label class="form-label">Tự động khóa sau khi chuyển ứng dụng</label>
      <div class="sec-timer-grid">
        ${[
          { sec: 0, label: 'Ngay lập tức' },
          { sec: 60, label: 'Sau 1 phút' },
          { sec: 300, label: 'Sau 5 phút' }
        ].map(opt => `
          <button type="button" class="sec-timer-btn ${lockConfig.autoLockSec === opt.sec ? 'active' : ''}" onclick="setAutoLockSec(${opt.sec})">${opt.label}</button>
        `).join('')}
      </div>
    </div>

    <button type="button" class="settings-btn ${lockConfig.biometricEnabled ? 'pill-slate' : 'pill-blue'}" onclick="toggleBiometricLock()">
      <span>${lockConfig.biometricEnabled ? 'Tắt mở khóa bằng Face ID' : 'Bật mở khóa bằng Face ID (Passkey)'}</span>
      <span>${lockConfig.biometricEnabled ? '✕' : '›'}</span>
    </button>
    <button type="button" class="settings-btn pill-slate" onclick="openPinSetupModal('change')">
      <span>Đổi Passcode (4 hoặc 6 số)</span>
      <span>›</span>
    </button>
    <button type="button" class="settings-btn pill-amber" onclick="lockApp(true)">
      <span>Khóa ứng dụng ngay</span>
      <span>🔒</span>
    </button>
    <button type="button" class="btn-danger" onclick="openPinSetupModal('disable')">Tắt khóa bảo mật</button>
  ` : `
    <div class="info-box">
      <strong>Bảo vệ dữ liệu cá nhân:</strong> Thiết lập mã <strong>Passcode 4 hoặc 6 số</strong> (lưu dạng băm SHA-256 trên máy, hoạt động 100% offline). Sau khi bật Passcode, bạn có thể kích hoạt thêm <strong>Face ID</strong> trên iPhone.
    </div>
    <p style="margin:0 0 14px;font-size:12px;line-height:1.5;color:var(--muted);">
      Lưu ý: Passcode lưu cục bộ trên thiết bị này. Hãy sao lưu file JSON định kỳ để không mất dữ liệu nếu quên mã.
    </p>
    <button type="button" class="btn-primary" onclick="openPinSetupModal('enable')">Thiết lập Passcode</button>
  `;

  openModal(`
    <div class="modal-head">
      <div>
        <h3 class="modal-title">Khóa bảo mật</h3>
        <p style="margin:2px 0 0;font-size:11px;color:var(--muted);">Passcode & Face ID trên thiết bị</p>
      </div>
      <button type="button" class="close-btn" onclick="openSettingsModal()">×</button>
    </div>
    ${bodyHTML}
  `);
}

function setPinSetupLength(len) {
  lockRuntime.setupPinLen = len === 6 ? 6 : 4;
  document.querySelectorAll('[data-pin-len]').forEach(b => {
    b.classList.toggle('active', Number(b.dataset.pinLen) === lockRuntime.setupPinLen);
  });
  const p1 = document.getElementById('sec-pin-new');
  const p2 = document.getElementById('sec-pin-confirm');
  [p1, p2].forEach(el => {
    if (!el) return;
    el.maxLength = lockRuntime.setupPinLen;
    el.value = el.value.replace(/[^0-9]/g, '').slice(0, lockRuntime.setupPinLen);
    el.placeholder = `Nhập ${lockRuntime.setupPinLen} chữ số`;
  });
}

function openPinSetupModal(mode = 'enable') {
  const isEnable = mode === 'enable';
  const isChange = mode === 'change';
  const isDisable = mode === 'disable';
  lockRuntime.setupPinLen = isChange ? lockConfig.pinLength : 4;

  const title = isEnable
    ? 'Thiết lập Passcode'
    : (isChange ? 'Đổi Passcode' : 'Tắt khóa bảo mật');

  const currentFieldHTML = (isChange || isDisable) ? `
    <div class="form-group">
      <label class="form-label">Passcode hiện tại (${lockConfig.pinLength} số)</label>
      <input type="password" id="sec-pin-current" class="form-input pin-setup-input tabular-nums" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="${lockConfig.pinLength}" placeholder="Nhập ${lockConfig.pinLength} chữ số" oninput="this.value=this.value.replace(/[^0-9]/g,'').slice(0,${lockConfig.pinLength})" />
    </div>
  ` : '';

  const newFieldsHTML = !isDisable ? `
    <div class="form-group">
      <label class="form-label">Độ dài Passcode</label>
      <div class="cat-kind-switch" style="margin-bottom:0;">
        <button type="button" data-pin-len="4" class="tx-type-btn ${lockRuntime.setupPinLen === 4 ? 'active' : ''}" onclick="setPinSetupLength(4)">4 số</button>
        <button type="button" data-pin-len="6" class="tx-type-btn ${lockRuntime.setupPinLen === 6 ? 'active' : ''}" onclick="setPinSetupLength(6)">6 số</button>
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">${isChange ? 'Passcode mới' : 'Nhập Passcode'}</label>
      <input type="password" id="sec-pin-new" class="form-input pin-setup-input tabular-nums" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="${lockRuntime.setupPinLen}" placeholder="Nhập ${lockRuntime.setupPinLen} chữ số" oninput="this.value=this.value.replace(/[^0-9]/g,'').slice(0,lockRuntime.setupPinLen)" />
    </div>
    <div class="form-group">
      <label class="form-label">Nhập lại Passcode</label>
      <input type="password" id="sec-pin-confirm" class="form-input pin-setup-input tabular-nums" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="${lockRuntime.setupPinLen}" placeholder="Nhập lại ${lockRuntime.setupPinLen} chữ số" oninput="this.value=this.value.replace(/[^0-9]/g,'').slice(0,lockRuntime.setupPinLen)" />
    </div>
  ` : `
    <p style="margin:0 0 12px;font-size:12.5px;line-height:1.5;color:var(--muted);">
      Nhập Passcode hiện tại để xác nhận tắt khóa ứng dụng (bao gồm cả Face ID nếu đang bật).
    </p>
  `;

  openModal(`
    <div class="modal-head">
      <h3 class="modal-title">${title}</h3>
      <button type="button" class="close-btn" onclick="openSecurityModal()">×</button>
    </div>
    <form id="sec-pin-form" novalidate>
      ${currentFieldHTML}
      ${newFieldsHTML}
      <button type="submit" class="${isDisable ? 'btn-danger' : 'btn-primary'}" style="${isDisable ? 'margin-top:4px;padding:13px;font-size:13.5px;' : ''}">
        ${isEnable ? 'Lưu Passcode' : (isChange ? 'Cập nhật Passcode' : 'Xác nhận tắt khóa')}
      </button>
    </form>
  `);

  document.getElementById('sec-pin-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    if (isChange || isDisable) {
      const curVal = (document.getElementById('sec-pin-current')?.value || '').trim();
      if (curVal.length !== lockConfig.pinLength) {
        return showToast(`Vui lòng nhập đủ ${lockConfig.pinLength} số hiện tại`);
      }
      const curHash = await hashPin(curVal, lockConfig.pinSalt);
      if (curHash !== lockConfig.pinHash) {
        return showToast('Passcode hiện tại không đúng');
      }
    }

    if (isDisable) {
      lockConfig = { ...DEFAULT_LOCK_CONFIG };
      saveLockConfig();
      showToast('Đã tắt khóa bảo mật');
      openSecurityModal();
      return;
    }

    const targetLen = lockRuntime.setupPinLen;
    const newVal = (document.getElementById('sec-pin-new')?.value || '').trim();
    const confirmVal = (document.getElementById('sec-pin-confirm')?.value || '').trim();

    if (newVal.length !== targetLen || !/^\d+$/.test(newVal)) {
      return showToast(`Passcode phải gồm đúng ${targetLen} chữ số`);
    }
    if (newVal !== confirmVal) {
      return showToast('Passcode nhập lại chưa khớp');
    }

    const salt = randomHex(16);
    const pinHash = await hashPin(newVal, salt);
    lockConfig.enabled = true;
    lockConfig.pinLength = targetLen;
    lockConfig.pinSalt = salt;
    lockConfig.pinHash = pinHash;
    lockRuntime.unlockedOnce = true;
    saveLockConfig();

    showToast(isEnable ? 'Đã bật khóa Passcode' : 'Đã đổi Passcode thành công');
    openSecurityModal();
  });
}

document.addEventListener('keydown', (e) => {
  if (!lockRuntime.isLocked) return;
  if (e.key >= '0' && e.key <= '9') {
    e.preventDefault();
    pressLockDigit(e.key);
  } else if (e.key === 'Backspace') {
    e.preventDefault();
    pressLockBackspace();
  }
});

document.addEventListener('visibilitychange', () => {
  if (!lockConfig.enabled || !lockConfig.pinHash) return;
  if (document.visibilityState === 'hidden') {
    if (Date.now() < lockRuntime.suspendUntil) return;
    lockRuntime.hiddenAt = Date.now();
    if (lockConfig.autoLockSec === 0 && !lockRuntime.isLocked) {
      lockApp(false);
    }
  } else if (document.visibilityState === 'visible') {
    const hiddenAt = lockRuntime.hiddenAt;
    lockRuntime.hiddenAt = 0;
    if (!hiddenAt || lockRuntime.isLocked) return;
    if (Date.now() < lockRuntime.suspendUntil) return;
    const elapsedSec = (Date.now() - hiddenAt) / 1000;
    if (elapsedSec >= lockConfig.autoLockSec) {
      lockApp(false);
    }
  }
});

window.addEventListener('pagehide', () => {
  if (!lockConfig.enabled || !lockConfig.pinHash) return;
  if (Date.now() < lockRuntime.suspendUntil) return;
  lockRuntime.hiddenAt = Date.now();
  if (lockConfig.autoLockSec === 0 && !lockRuntime.isLocked) {
    lockApp(false);
  }
});

// ============================================================================
// 10. BOOTSTRAP
// ============================================================================
document.querySelectorAll('.nav-tab').forEach(btn => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});
document.getElementById('btn-quick-add').addEventListener('click', () => openQuickAddModal('expense'));
document.getElementById('btn-open-settings').addEventListener('click', openSettingsModal);
document.getElementById('btn-quick-lock').addEventListener('click', () => lockApp(true));

loadLockConfigSync();
syncQuickLockButton();
if (lockConfig.enabled && lockConfig.pinHash) {
  lockApp(false);
} else {
  document.documentElement.classList.remove('app-locked');
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persist().catch(() => {});
}

(async () => {
  const [loaded, restoredLock] = await Promise.all([
    loadStateAsync(),
    loadLockConfigAsync()
  ]);
  if (!loaded) {
    seedSampleData();
  }
  syncQuickLockButton();
  if (restoredLock && lockConfig.enabled && lockConfig.pinHash && !lockRuntime.unlockedOnce && !lockRuntime.isLocked) {
    lockApp(false);
  }
  render();
})();
