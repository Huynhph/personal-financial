'use strict';

const STORAGE_KEY = 'vi_tui_tien_pwa_v1';
const IDB_NAME = 'vi_tui_tien_idb';
const IDB_STORE = 'app_state';
const IDB_RECORD_KEY = 'main';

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

const CATEGORY_ICONS = [
  '🍔', '🏠', '🍼', '🛵', '🛍️', '💊', '☕', '✨',
  '⚡', '📱', '🎬', '✈️', '📚', '🐾', '🎁', '🏋️',
  '💄', '🔧', '💰', '🧾'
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

const POCKET_ICONS = ['🏠', '👤', '🍼', '🐷', '🚗', '✈️', '💼', '🎁'];

const state = {
  activeTab: 'home',
  reportPeriod: 'month',
  reportOffset: 0,
  selectedPocketFilter: 'all',
  pockets: [],
  categories: [],
  transactions: [],
  recurring: []
};

let pendingTxDraft = null;

function cloneDefaultCategories() {
  return DEFAULT_CATEGORIES.map(c => ({ ...c }));
}

function getCategoryById(id) {
  const found = state.categories.find(c => c.id === id);
  if (found) return found;
  return state.categories[state.categories.length - 1] || {
    id: 'other', name: 'Khác', icon: '✨', color: '#64748B', bg: '#F8FAFC'
  };
}

function countCategoryUsage(catId) {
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

async function idbRead() {
  try {
    const db = await openIDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_RECORD_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    return null;
  }
}

async function idbWrite(payload) {
  try {
    const db = await openIDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(payload, IDB_RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {}
}

function getPersistPayload() {
  return {
    version: 4,
    updatedAt: new Date().toISOString(),
    pockets: state.pockets,
    categories: state.categories,
    transactions: state.transactions,
    recurring: state.recurring
  };
}

function saveState() {
  const payload = getPersistPayload();
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(payload)); } catch (e) {}
  idbWrite(payload);
}

async function loadStateAsync() {
  const idbData = await idbRead();
  if (idbData && Array.isArray(idbData.pockets) && idbData.pockets.length > 0) {
    state.pockets = idbData.pockets;
    const hasCats = Array.isArray(idbData.categories) && idbData.categories.length > 0;
    state.categories = hasCats ? idbData.categories : cloneDefaultCategories();
    state.transactions = Array.isArray(idbData.transactions) ? idbData.transactions : [];
    state.recurring = Array.isArray(idbData.recurring) ? idbData.recurring : [];
    if (!hasCats) saveState();
    return true;
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.pockets) && parsed.pockets.length > 0) {
        state.pockets = parsed.pockets;
        const hasCats = Array.isArray(parsed.categories) && parsed.categories.length > 0;
        state.categories = hasCats ? parsed.categories : cloneDefaultCategories();
        state.transactions = Array.isArray(parsed.transactions) ? parsed.transactions : [];
        state.recurring = Array.isArray(parsed.recurring) ? parsed.recurring : [];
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
    { id: uid('tx'), type: 'income', amount: 5000000, pocketId: 'pk_saving', categoryId: 'saving_transfer', date: mkDate(0, 2), note: 'Trích lương vào quỹ tiết kiệm' },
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
    return `
      <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${rh.toFixed(1)}" rx="7" fill="url(#glassBarGrad)"/>
      ${b.value > 0 && buckets.length <= 7 ? `<text x="${cx.toFixed(1)}" y="${Math.max(10, y - 5).toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="700" fill="var(--text-2)">${formatShortVND(b.value)}</text>` : ''}
      <text x="${cx.toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="9" font-weight="600" fill="var(--muted)">${b.label}</text>
    `;
  }).join('');

  const defs = `<defs><linearGradient id="glassBarGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#5AC8FA"/><stop offset="45%" stop-color="#0A84FF"/><stop offset="100%" stop-color="#0055D4"/></linearGradient></defs>`;
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block;height:auto;">${defs}${gridLines}${bars}</svg>`;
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
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
}

function openModal(html) {
  const root = document.getElementById('modal-root');
  const card = document.getElementById('modal-card');
  card.innerHTML = html;
  root.classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal-root').classList.add('hidden');
  document.getElementById('modal-card').innerHTML = '';
}

document.getElementById('modal-root').addEventListener('click', (e) => {
  if (e.target.id === 'modal-root') closeModal();
});

// ============================================================================
// 6. VIEWS
// ============================================================================
function render() {
  const main = document.getElementById('main-content');
  const titleEl = document.getElementById('header-title');
  const subtitleEl = document.getElementById('header-subtitle');

  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === state.activeTab);
  });

  const dueCount = getDueRecurringItems().length;
  document.getElementById('recurring-badge').classList.toggle('hidden', dueCount === 0);

  if (state.activeTab === 'home') {
    subtitleEl.textContent = 'Ví Túi Tiền';
    titleEl.textContent = 'Tổng quan';
    main.innerHTML = renderHomeView();
  } else if (state.activeTab === 'reports') {
    subtitleEl.textContent = 'Báo cáo & Biểu đồ';
    titleEl.textContent = 'Thống kê chi tiêu';
    main.innerHTML = renderReportsView();
  } else if (state.activeTab === 'recurring') {
    subtitleEl.textContent = 'Tự động hàng tháng';
    titleEl.textContent = 'Chi phí định kỳ';
    main.innerHTML = renderRecurringView();
  } else if (state.activeTab === 'pockets') {
    subtitleEl.textContent = 'Phân bổ ngân quỹ';
    titleEl.textContent = 'Các túi tiền';
    main.innerHTML = renderPocketsView();
  }
}

function renderHomeView() {
  const totalBal = getTotalBalance();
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
    return `
      <button type="button" class="pocket-mini ${isSelected ? 'selected' : ''}" onclick="togglePocketFilter('${p.id}')">
        <div class="pocket-mini-top">
          <span class="emoji-badge" style="background:${p.soft}">${p.icon}</span>
          <span class="dot" style="background:${p.color}"></span>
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
        <span class="hero-label">Tổng số dư các túi</span>
        <button type="button" class="hero-chip" onclick="openQuickAddModal('transfer')">⇄ Chuyển túi</button>
      </div>
      <p class="hero-balance tabular-nums">${formatVND(totalBal)}</p>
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
      const cat = getCategoryById(tx.categoryId);
      const pocket = state.pockets.find(p => p.id === tx.pocketId);
      let title = tx.note || cat.name;
      let sub = pocket ? `${pocket.icon} ${pocket.name}` : '';
      let amountText = `-${formatVND(tx.amount)}`;
      let amountClass = '';
      let iconHtml = `<span class="emoji-badge-lg" style="background:${cat.bg}">${cat.icon}</span>`;

      if (tx.type === 'income') {
        amountText = `+${formatVND(tx.amount)}`;
        amountClass = 'text-emerald';
        title = tx.note || 'Thu Nhập';
        iconHtml = '<span class="emoji-badge-lg" style="background:var(--pill-green-bg);color:var(--emerald);">↙</span>';
      } else if (tx.type === 'transfer') {
        const toPocket = state.pockets.find(p => p.id === tx.toPocketId);
        amountText = formatVND(tx.amount);
        amountClass = 'text-blue';
        title = tx.note || 'Chuyển giữa các túi';
        sub = `${pocket ? pocket.name : '?'} → ${toPocket ? toPocket.name : '?'}`;
        iconHtml = '<span class="emoji-badge-lg" style="background:var(--pill-blue-bg);color:var(--blue);">⇄</span>';
      }

      return `
        <div class="tx-row" onclick="openTransactionDetail('${tx.id}')">
          <div class="tx-left">
            ${iconHtml}
            <div style="min-width:0;">
              <p class="tx-title truncate">${escapeHtml(title)}</p>
              <p class="tx-sub truncate">${escapeHtml(sub)}${tx.type === 'expense' ? ` • ${escapeHtml(cat.name)}` : ''}</p>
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

  // Trend buckets
  const buckets = [];
  if (state.reportPeriod === 'day') {
    for (let i = -6; i <= 0; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const iso = toLocalISO(d);
      const sum = state.transactions.filter(t => t.type === 'expense' && t.date === iso).reduce((s, t) => s + t.amount, 0);
      buckets.push({ label: `${d.getDate()}/${d.getMonth() + 1}`, value: sum });
    }
  } else if (state.reportPeriod === 'week') {
    const dayNames = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
    for (let i = 0; i < 7; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const iso = toLocalISO(d);
      const sum = expenses.filter(t => t.date === iso).reduce((s, t) => s + t.amount, 0);
      buckets.push({ label: dayNames[i], value: sum });
    }
  } else if (state.reportPeriod === 'month') {
    const daysInMonth = end.getDate();
    for (let w = 0; w < 5; w++) {
      const dStart = w * 7 + 1;
      if (dStart > daysInMonth) break;
      const dEnd = Math.min((w + 1) * 7, daysInMonth);
      const sum = expenses.filter(t => {
        const dayNum = Number(t.date.split('-')[2]);
        return dayNum >= dStart && dayNum <= dEnd;
      }).reduce((s, t) => s + t.amount, 0);
      buckets.push({ label: `${dStart}-${dEnd}`, value: sum });
    }
  } else if (state.reportPeriod === 'quarter') {
    for (let m = 0; m < 3; m++) {
      const mIdx = start.getMonth() + m;
      const sum = expenses.filter(t => Number(t.date.split('-')[1]) - 1 === mIdx).reduce((s, t) => s + t.amount, 0);
      buckets.push({ label: `Thg ${mIdx + 1}`, value: sum });
    }
  } else {
    for (let m = 0; m < 12; m++) {
      const sum = expenses.filter(t => Number(t.date.split('-')[1]) - 1 === m).reduce((s, t) => s + t.amount, 0);
      buckets.push({ label: `T${m + 1}`, value: sum });
    }
  }

  // Category breakdown
  const catMap = {};
  for (const tx of expenses) {
    const resolvedCat = getCategoryById(tx.categoryId);
    if (!catMap[resolvedCat.id]) catMap[resolvedCat.id] = { cat: resolvedCat, amount: 0, count: 0 };
    catMap[resolvedCat.id].amount += tx.amount;
    catMap[resolvedCat.id].count += 1;
  }

  const catRows = Object.values(catMap)
    .map(data => {
      const pct = totalExp > 0 ? (data.amount / totalExp) * 100 : 0;
      return { ...data, pct };
    })
    .sort((a, b) => b.amount - a.amount);

  const categoryTableHTML = catRows.length === 0
    ? '<div style="padding:24px;text-align:center;font-size:12px;color:var(--light);">Không có khoản chi nào trong kỳ này.</div>'
    : `
      <table class="report-table">
        <thead>
          <tr>
            <th>Danh mục</th>
            <th style="text-align:center;">Lần</th>
            <th style="text-align:right;">Tỷ trọng</th>
            <th style="text-align:right;">Số tiền</th>
          </tr>
        </thead>
        <tbody>
          ${catRows.map(row => `
            <tr onclick="openCategoryDrill('${row.cat.id}')">
              <td>
                <div style="display:flex;align-items:center;gap:8px;">
                  <span class="emoji-badge" style="width:28px;height:28px;font-size:14px;background:${row.cat.bg}">${row.cat.icon}</span>
                  <div style="min-width:0;">
                    <div class="truncate" style="font-weight:600;color:var(--text);">${escapeHtml(row.cat.name)}</div>
                    <div class="bar-track"><div class="bar-fill" style="width:${row.pct.toFixed(1)}%;background:${row.cat.color};"></div></div>
                  </div>
                </div>
              </td>
              <td class="tabular-nums" style="text-align:center;color:var(--muted);">${row.count}</td>
              <td class="tabular-nums" style="text-align:right;color:var(--text-2);font-weight:600;">${row.pct.toFixed(1)}%</td>
              <td class="tabular-nums" style="text-align:right;font-weight:700;color:var(--text);">${formatVND(row.amount)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;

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
      <h3 class="card-title">Xu hướng chi tiêu</h3>
      ${renderBarChartSVG(buckets)}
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
        <button type="button" class="link-btn" onclick="openCategoryManagerModal()">Quản lý</button>
      </div>
      ${categoryTableHTML}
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
    const cat = getCategoryById(r.categoryId);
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
    type: typeEl.value || 'expense',
    amount: document.getElementById('tx-amount')?.value || '',
    pocketId: document.getElementById('tx-pocket')?.value || '',
    toPocketId: document.getElementById('tx-to-pocket')?.value || '',
    categoryId: document.getElementById('tx-category')?.value || '',
    date: document.getElementById('tx-date')?.value || todayISO(),
    note: document.getElementById('tx-note')?.value || ''
  };
}

function openAddCategoryFromTx() {
  pendingTxDraft = captureTxDraft();
  openCategoryModal(null, 'tx');
}

function openCategoryManagerFromTx() {
  pendingTxDraft = captureTxDraft();
  openCategoryManagerModal('tx');
}

function openQuickAddModal(defaultType = 'expense', defaultPocketId = null, draft = null) {
  const activeType = draft ? draft.type : defaultType;
  const pocketId = (draft && draft.pocketId) || defaultPocketId || (state.pockets[0] ? state.pockets[0].id : '');
  const otherPocket = state.pockets.find(p => p.id !== pocketId);
  const otherPocketId = (draft && draft.toPocketId) || (otherPocket ? otherPocket.id : pocketId);
  const defaultCatId = (draft && draft.categoryId && state.categories.some(c => c.id === draft.categoryId))
    ? draft.categoryId
    : (state.categories[0] ? state.categories[0].id : '');

  openModal(`
    <div class="modal-head">
      <h3 class="modal-title">Ghi giao dịch mới</h3>
      <button type="button" class="close-btn" onclick="closeModal()">×</button>
    </div>
    <form id="tx-form">
      <div class="type-switch">
        <button type="button" data-tx-type="expense" class="tx-type-btn">Chi tiêu</button>
        <button type="button" data-tx-type="income" class="tx-type-btn">Thu Nhập</button>
        <button type="button" data-tx-type="transfer" class="tx-type-btn">Chuyển túi</button>
      </div>
      <input type="hidden" id="tx-type" value="${activeType}" />

      <div class="form-group">
        <label class="form-label">Số tiền (VNĐ)</label>
        <input type="number" id="tx-amount" class="form-input form-amount tabular-nums" required min="1000" step="1000" placeholder="Ví dụ: 150000" value="${draft && draft.amount ? escapeHtml(draft.amount) : ''}" />
        <div class="quick-chips">
          ${[50000, 100000, 200000, 500000].map(v => `<button type="button" class="quick-chip" onclick="addQuickAmount(${v})">+${formatShortVND(v)}</button>`).join('')}
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" id="lbl-pocket-from">Trừ từ túi</label>
        <select id="tx-pocket" class="form-select">
          ${state.pockets.map(p => `<option value="${p.id}" ${p.id === pocketId ? 'selected' : ''}>${p.icon} ${escapeHtml(p.name)} (${formatVND(getPocketBalance(p.id))})</option>`).join('')}
        </select>
      </div>

      <div class="form-group hidden" id="wrap-to-pocket">
        <label class="form-label">Chuyển đến túi</label>
        <select id="tx-to-pocket" class="form-select">
          ${state.pockets.map(p => `<option value="${p.id}" ${p.id === otherPocketId ? 'selected' : ''}>${p.icon} ${escapeHtml(p.name)} (${formatVND(getPocketBalance(p.id))})</option>`).join('')}
        </select>
      </div>

      <div class="form-group" id="wrap-category">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px;">
          <label class="form-label" style="margin:0;">Danh mục chi tiêu</label>
          <button type="button" class="link-btn" style="font-size:11px;" onclick="openCategoryManagerFromTx()">Quản lý danh mục</button>
        </div>
        <div class="cat-grid">
          ${state.categories.map(c => `
            <button type="button" data-cat="${c.id}" class="cat-pick ${c.id === defaultCatId ? 'active' : ''}" onclick="selectTxCategory('${c.id}')">
              <div style="font-size:18px;">${c.icon}</div>
              <div class="truncate" style="font-size:10px;font-weight:600;color:var(--text-2);margin-top:2px;">${escapeHtml(c.name)}</div>
            </button>
          `).join('')}
          <button type="button" class="cat-pick cat-pick-add" onclick="openAddCategoryFromTx()">
            <div style="font-size:18px;font-weight:700;">+</div>
            <div class="truncate" style="font-size:10px;font-weight:700;margin-top:2px;">Thêm</div>
          </button>
        </div>
        <input type="hidden" id="tx-category" value="${defaultCatId}" />
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;" class="form-group">
        <div>
          <label class="form-label">Ngày</label>
          <input type="date" id="tx-date" class="form-input" value="${draft && draft.date ? draft.date : todayISO()}" required style="font-size:12px;" />
        </div>
        <div>
          <label class="form-label">Ghi chú</label>
          <input type="text" id="tx-note" class="form-input" placeholder="VD: Ăn trưa, Grab..." style="font-size:12px;" value="${draft && draft.note ? escapeHtml(draft.note) : ''}" />
        </div>
      </div>

      <button type="submit" class="btn-primary">Lưu giao dịch</button>
    </form>
  `);

  const setTypeUI = (type) => {
    document.getElementById('tx-type').value = type;
    document.querySelectorAll('.tx-type-btn').forEach(b => b.classList.toggle('active', b.dataset.txType === type));
    document.getElementById('wrap-to-pocket').classList.toggle('hidden', type !== 'transfer');
    document.getElementById('wrap-category').classList.toggle('hidden', type !== 'expense');
    document.getElementById('lbl-pocket-from').textContent = type === 'transfer' ? 'Từ túi' : (type === 'income' ? 'Thu nhập vào túi' : 'Trừ từ túi');
  };

  document.querySelectorAll('.tx-type-btn').forEach(b => b.addEventListener('click', () => setTypeUI(b.dataset.txType)));
  setTypeUI(activeType);

  document.getElementById('tx-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const type = document.getElementById('tx-type').value;
    const amount = Number(document.getElementById('tx-amount').value);
    const pkId = document.getElementById('tx-pocket').value;
    const toPkId = document.getElementById('tx-to-pocket').value;
    const categoryId = document.getElementById('tx-category').value;
    const date = document.getElementById('tx-date').value;
    const note = document.getElementById('tx-note').value.trim();

    if (!amount || amount <= 0) return showToast('Vui lòng nhập số tiền hợp lệ');
    if (type === 'transfer' && pkId === toPkId) return showToast('Hãy chọn 2 túi khác nhau');

    const fallbackCat = state.categories[state.categories.length - 1]?.id || 'other';
    state.transactions.unshift({
      id: uid('tx'),
      type,
      amount,
      pocketId: pkId,
      toPocketId: type === 'transfer' ? toPkId : null,
      categoryId: type === 'expense' ? categoryId : fallbackCat,
      date,
      note
    });
    pendingTxDraft = null;
    saveState();
    closeModal();
    showToast('Đã lưu giao dịch');
    render();
  });
}

function addQuickAmount(val) {
  const input = document.getElementById('tx-amount');
  if (input) input.value = (Number(input.value) || 0) + val;
}

function selectTxCategory(catId) {
  document.getElementById('tx-category').value = catId;
  document.querySelectorAll('.cat-pick').forEach(btn => btn.classList.toggle('active', btn.dataset.cat === catId));
}

function openTransactionDetail(txId) {
  const tx = state.transactions.find(t => t.id === txId);
  if (!tx) return;
  const cat = getCategoryById(tx.categoryId);
  openModal(`
    <div class="modal-head">
      <h3 class="modal-title">Chi tiết giao dịch</h3>
      <button type="button" class="close-btn" onclick="closeModal()">×</button>
    </div>
    <div style="background:var(--surface-soft);border:1px solid var(--divider);border-radius:20px;padding:18px;text-align:center;margin-bottom:14px;">
      <p style="margin:0 0 4px;font-size:12px;color:var(--muted);">${tx.type === 'expense' ? escapeHtml(cat.name) : (tx.type === 'income' ? 'Thu Nhập' : 'Chuyển túi')}</p>
      <p class="tabular-nums ${tx.type === 'income' ? 'text-emerald' : ''}" style="margin:0;font-size:24px;font-weight:800;">
        ${tx.type === 'expense' ? '-' : (tx.type === 'income' ? '+' : '')}${formatVND(tx.amount)}
      </p>
    </div>
    <div style="font-size:13px;">
      <div style="display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid var(--divider);"><span style="color:var(--muted);">Ngày</span><strong>${formatDateVN(tx.date)}</strong></div>
      <div style="display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid var(--divider);"><span style="color:var(--muted);">Túi tiền</span><strong>${escapeHtml(getPocketName(tx.pocketId))}${tx.toPocketId ? ` → ${escapeHtml(getPocketName(tx.toPocketId))}` : ''}</strong></div>
      <div style="display:flex;justify-content:space-between;padding:9px 0;"><span style="color:var(--muted);">Ghi chú</span><strong>${escapeHtml(tx.note || '—')}</strong></div>
    </div>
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

function openCategoryDrill(catId) {
  const cat = getCategoryById(catId);
  const { start, end, label } = getPeriodBounds(state.reportPeriod, state.reportOffset);
  const txs = filterTransactionsByRange(start, end, 'expense')
    .filter(t => getCategoryById(t.categoryId).id === cat.id)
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
        <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--divider);">
          <div>
            <p style="margin:0;font-size:12px;font-weight:600;color:var(--text);">${escapeHtml(t.note || cat.name)}</p>
            <p style="margin:2px 0 0;font-size:11px;color:var(--light);">${formatDateVN(t.date)} • ${escapeHtml(getPocketName(t.pocketId))}</p>
          </div>
          <p class="tabular-nums" style="margin:0;font-size:12px;font-weight:700;">${formatVND(t.amount)}</p>
        </div>
      `).join('')}
    </div>
  `);
}

// ============================================================================
// 8. CATEGORY MANAGEMENT (ADD / EDIT / DELETE)
// ============================================================================
function openCategoryManagerModal(returnTarget = null) {
  const rowsHTML = state.categories.map(c => {
    const usage = countCategoryUsage(c.id);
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
          <button type="button" class="cat-mgr-btn pill-slate" onclick="openCategoryModal('${c.id}', '${returnTarget === 'tx' ? 'manager-tx' : 'manager'}')">Sửa</button>
          ${state.categories.length > 1 ? `<button type="button" class="cat-mgr-btn pill-rose" onclick="openDeleteCategoryModal('${c.id}', '${returnTarget === 'tx' ? 'manager-tx' : 'manager'}')">Xóa</button>` : ''}
        </div>
      </div>
    `;
  }).join('');

  const closeAction = returnTarget === 'tx'
    ? 'returnToPendingTx()'
    : 'closeModal()';

  openModal(`
    <div class="modal-head">
      <div>
        <h3 class="modal-title">Quản lý danh mục</h3>
        <p style="margin:2px 0 0;font-size:11px;color:var(--muted);">${state.categories.length} danh mục chi tiêu</p>
      </div>
      <button type="button" class="close-btn" onclick="${closeAction}">×</button>
    </div>
    <button type="button" class="btn-soft-blue" onclick="openCategoryModal(null, '${returnTarget === 'tx' ? 'manager-tx' : 'manager'}')">+ Thêm danh mục mới</button>
    <div class="cat-mgr-list">${rowsHTML}</div>
    ${returnTarget === 'tx' ? '<button type="button" class="btn-primary" onclick="returnToPendingTx()">Quay lại ghi giao dịch</button>' : ''}
  `);
}

function returnToPendingTx(selectedCatId = null) {
  const draft = pendingTxDraft ? { ...pendingTxDraft } : { type: 'expense' };
  if (selectedCatId) draft.categoryId = selectedCatId;
  pendingTxDraft = null;
  openQuickAddModal(draft.type || 'expense', draft.pocketId || null, draft);
}

function openCategoryModal(catId = null, returnContext = 'manager') {
  const existing = catId ? state.categories.find(c => c.id === catId) : null;
  const selIcon = existing ? existing.icon : CATEGORY_ICONS[0];
  const selColor = existing ? existing.color : CATEGORY_COLORS[0].hex;
  const selBg = existing ? existing.bg : CATEGORY_COLORS[0].bg;

  const backAction = returnContext === 'tx'
    ? 'returnToPendingTx()'
    : (returnContext === 'manager-tx' ? "openCategoryManagerModal('tx')" : 'openCategoryManagerModal()');

  openModal(`
    <div class="modal-head">
      <h3 class="modal-title">${existing ? 'Chỉnh sửa danh mục' : 'Thêm danh mục mới'}</h3>
      <button type="button" class="close-btn" onclick="${backAction}">×</button>
    </div>
    <form id="cat-form">
      <div class="form-group">
        <label class="form-label">Tên danh mục</label>
        <input type="text" id="cat-name" class="form-input" required maxlength="40" value="${existing ? escapeHtml(existing.name) : ''}" placeholder="VD: Cà phê, Thú cưng, Tiền điện..." />
      </div>

      <div class="form-group">
        <label class="form-label">Biểu tượng</label>
        <div class="icon-grid">
          ${CATEGORY_ICONS.map(ic => `<button type="button" data-cat-icon="${ic}" class="pk-icon-btn ${ic === selIcon ? 'active' : ''}" onclick="pickCategoryIcon('${ic}')">${ic}</button>`).join('')}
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
      ${existing && state.categories.length > 1 ? `<button type="button" class="btn-danger" onclick="openDeleteCategoryModal('${existing.id}', '${returnContext}')">Xóa danh mục này</button>` : ''}
    </form>
  `);

  document.getElementById('cat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('cat-name').value.trim();
    const customIcon = document.getElementById('cat-icon-custom').value.trim();
    const icon = customIcon || document.getElementById('cat-icon').value || '🏷️';
    const color = document.getElementById('cat-color').value || CATEGORY_COLORS[0].hex;
    const bg = document.getElementById('cat-bg').value || CATEGORY_COLORS[0].bg;

    if (!name) return showToast('Vui lòng nhập tên danh mục');

    let savedId = null;
    if (existing) {
      Object.assign(existing, { name, icon, color, bg });
      savedId = existing.id;
    } else {
      savedId = uid('cat');
      state.categories.push({ id: savedId, name, icon, color, bg });
    }
    saveState();
    render();
    showToast(existing ? `Đã cập nhật "${name}"` : `Đã thêm danh mục "${name}"`);

    if (returnContext === 'tx') {
      returnToPendingTx(savedId);
    } else if (returnContext === 'manager-tx') {
      openCategoryManagerModal('tx');
    } else {
      openCategoryManagerModal();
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

function openDeleteCategoryModal(catId, returnContext = 'manager') {
  if (state.categories.length <= 1) return showToast('Cần giữ lại ít nhất 1 danh mục');
  const target = state.categories.find(c => c.id === catId);
  if (!target) return;

  const others = state.categories.filter(c => c.id !== catId);
  const defaultFallback = others.find(c => c.id === 'saving_transfer') || others[0];
  const usage = countCategoryUsage(catId);
  const backAction = returnContext === 'manager-tx'
    ? "openCategoryManagerModal('tx')"
    : 'openCategoryManagerModal()';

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
    <button type="button" class="btn-danger" style="margin-top:0;padding:13px;font-size:13.5px;" onclick="confirmDeleteCategory('${catId}', '${returnContext}')">${usage.total > 0 ? 'Chuyển dữ liệu & Xóa' : 'Xóa danh mục'}</button>
    <button type="button" class="pill-btn pill-slate" style="width:100%;margin-top:8px;padding:11px;" onclick="${backAction}">Hủy</button>
  `);
}

function confirmDeleteCategory(catId, returnContext = 'manager') {
  if (state.categories.length <= 1) return showToast('Cần giữ lại ít nhất 1 danh mục');
  const others = state.categories.filter(c => c.id !== catId);
  const fallbackEl = document.getElementById('del-cat-fallback');
  const fallbackId = (fallbackEl && fallbackEl.value) || (others[0] ? others[0].id : '');

  for (const tx of state.transactions) {
    if (tx.categoryId === catId) tx.categoryId = fallbackId;
  }
  for (const rec of state.recurring) {
    if (rec.categoryId === catId) rec.categoryId = fallbackId;
  }
  if (pendingTxDraft && pendingTxDraft.categoryId === catId) {
    pendingTxDraft.categoryId = fallbackId;
  }

  state.categories = others;
  saveState();
  render();
  showToast('Đã xóa danh mục');

  if (returnContext === 'manager-tx') {
    openCategoryManagerModal('tx');
  } else {
    openCategoryManagerModal();
  }
}

function openRecurringModal(recId = null) {
  const existing = recId ? state.recurring.find(r => r.id === recId) : null;
  openModal(`
    <div class="modal-head">
      <h3 class="modal-title">${existing ? 'Sửa khoản định kỳ' : 'Thêm chi phí định kỳ hàng tháng'}</h3>
      <button type="button" class="close-btn" onclick="closeModal()">×</button>
    </div>
    <form id="rec-form">
      <div class="form-group">
        <label class="form-label">Tên khoản chi</label>
        <input type="text" id="rec-title" class="form-input" required value="${existing ? escapeHtml(existing.title) : ''}" placeholder="VD: Tiền nhà, Học phí bé, iCloud..." />
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;" class="form-group">
        <div>
          <label class="form-label">Số tiền (VNĐ)</label>
          <input type="number" id="rec-amount" class="form-input tabular-nums" required min="1000" step="1000" value="${existing ? existing.amount : ''}" />
        </div>
        <div>
          <label class="form-label">Ngày hàng tháng (1-28)</label>
          <input type="number" id="rec-day" class="form-input tabular-nums" required min="1" max="28" value="${existing ? existing.dayOfMonth : 5}" />
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Trừ từ túi tiền</label>
        <select id="rec-pocket" class="form-select">
          ${state.pockets.map(p => `<option value="${p.id}" ${existing && existing.pocketId === p.id ? 'selected' : ''}>${p.icon} ${escapeHtml(p.name)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px;">
          <label class="form-label" style="margin:0;">Danh mục</label>
          <button type="button" class="link-btn" style="font-size:11px;" onclick="openCategoryManagerModal()">Quản lý danh mục</button>
        </div>
        <select id="rec-cat" class="form-select">
          ${state.categories.map(c => `<option value="${c.id}" ${existing && existing.categoryId === c.id ? 'selected' : ''}>${c.icon} ${escapeHtml(c.name)}</option>`).join('')}
        </select>
      </div>
      <button type="submit" class="btn-primary">${existing ? 'Cập nhật' : 'Lưu khoản định kỳ'}</button>
      ${existing ? `<button type="button" class="btn-danger" onclick="deleteRecurring('${existing.id}')">Xóa khoản định kỳ này</button>` : ''}
    </form>
  `);

  document.getElementById('rec-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('rec-title').value.trim();
    const amount = Number(document.getElementById('rec-amount').value);
    const dayOfMonth = Math.min(28, Math.max(1, Number(document.getElementById('rec-day').value)));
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

  openModal(`
    <div class="modal-head">
      <h3 class="modal-title">${existing ? 'Chỉnh sửa túi tiền' : 'Tạo túi tiền mới'}</h3>
      <button type="button" class="close-btn" onclick="closeModal()">×</button>
    </div>
    <form id="pk-form">
      <div class="form-group">
        <label class="form-label">Tên túi tiền</label>
        <input type="text" id="pk-name" class="form-input" required value="${existing ? escapeHtml(existing.name) : ''}" placeholder="VD: Tiền du lịch, Quỹ khẩn cấp..." />
      </div>
      <div class="form-group">
        <label class="form-label">Số dư ban đầu (VNĐ)</label>
        <input type="number" id="pk-init" class="form-input tabular-nums" required step="1000" value="${existing ? existing.initialBalance : 0}" />
      </div>
      <div class="form-group">
        <label class="form-label">Biểu tượng</label>
        <div class="icon-grid">
          ${POCKET_ICONS.map(ic => `<button type="button" data-pk-icon="${ic}" class="pk-icon-btn ${ic === selIcon ? 'active' : ''}" onclick="pickPocketIcon('${ic}')">${ic}</button>`).join('')}
        </div>
        <input type="hidden" id="pk-icon" value="${selIcon}" />
      </div>
      <div class="form-group">
        <label class="form-label">Màu sắc</label>
        <div class="color-row">
          ${POCKET_COLORS.map(c => `<button type="button" data-pk-color="${c.hex}" class="pk-color-btn ${c.hex === selColor ? 'active' : ''}" style="background:${c.hex}" onclick="pickPocketColor('${c.hex}', '${c.soft}')"></button>`).join('')}
        </div>
        <input type="hidden" id="pk-color" value="${selColor}" />
        <input type="hidden" id="pk-soft" value="${existing ? existing.soft : POCKET_COLORS[0].soft}" />
      </div>
      <button type="submit" class="btn-primary">${existing ? 'Lưu thay đổi' : 'Tạo túi tiền'}</button>
      ${existing && state.pockets.length > 1 ? `<button type="button" class="btn-danger" onclick="deletePocket('${existing.id}')">Xóa túi này</button>` : ''}
    </form>
  `);

  document.getElementById('pk-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('pk-name').value.trim();
    const initialBalance = Number(document.getElementById('pk-init').value) || 0;
    const icon = document.getElementById('pk-icon').value;
    const color = document.getElementById('pk-color').value;
    const soft = document.getElementById('pk-soft').value;

    if (existing) {
      Object.assign(existing, { name, initialBalance, icon, color, soft });
    } else {
      state.pockets.push({ id: uid('pk'), name, initialBalance, icon, color, soft });
    }
    saveState();
    closeModal();
    showToast(existing ? 'Đã cập nhật túi tiền' : 'Đã tạo túi tiền mới');
    render();
  });
}

function pickPocketIcon(ic) {
  document.getElementById('pk-icon').value = ic;
  document.querySelectorAll('.pk-icon-btn[data-pk-icon]').forEach(b => b.classList.toggle('active', b.dataset.pkIcon === ic));
}

function pickPocketColor(hex, soft) {
  document.getElementById('pk-color').value = hex;
  document.getElementById('pk-soft').value = soft;
  document.querySelectorAll('.pk-color-btn[data-pk-color]').forEach(b => b.classList.toggle('active', b.dataset.pkColor === hex));
}

function deletePocket(id) {
  if (state.pockets.length <= 1) return showToast('Cần giữ lại ít nhất 1 túi tiền');
  state.pockets = state.pockets.filter(p => p.id !== id);
  if (state.selectedPocketFilter === id) state.selectedPocketFilter = 'all';
  saveState();
  closeModal();
  showToast('Đã xóa túi tiền');
  render();
}

function openSettingsModal() {
  openModal(`
    <div class="modal-head">
      <h3 class="modal-title">Cài đặt & Dữ liệu</h3>
      <button type="button" class="close-btn" onclick="closeModal()">×</button>
    </div>
    <button type="button" class="settings-btn pill-blue" onclick="openCategoryManagerModal()"><span>Quản lý danh mục chi tiêu (${state.categories.length})</span><span>›</span></button>
    <div class="info-box">
      <strong>Cài lên iPhone:</strong> Mở link bằng <strong>Safari</strong> → chạm <strong>Chia sẻ</strong> → <strong>Thêm vào Màn hình chính</strong>. App hoạt động cả khi offline và lưu dữ liệu bền vững bằng IndexedDB.
    </div>
    <button type="button" class="settings-btn pill-green" onclick="exportBackupJSON()"><span>Sao lưu toàn bộ dữ liệu (JSON)</span><span>↓</span></button>
    <button type="button" class="settings-btn pill-blue" onclick="triggerImportJSON()"><span>Khôi phục từ file sao lưu (JSON)</span><span>↑</span></button>
    <button type="button" class="settings-btn pill-slate" onclick="exportCSV()"><span>Xuất bảng chi tiêu ra CSV (Excel)</span><span>↓</span></button>
    <button type="button" class="settings-btn pill-amber" onclick="resetDemoData()"><span>Khôi phục dữ liệu mẫu ban đầu</span><span>↺</span></button>
    <button type="button" class="settings-btn pill-rose" onclick="clearAllData()"><span>Xóa toàn bộ giao dịch (bắt đầu trắng)</span><span>✕</span></button>
  `);
}

function exportBackupJSON() {
  const payload = JSON.stringify(getPersistPayload(), null, 2);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `vi-tui-tien-backup-${todayISO()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Đã tải file sao lưu JSON');
}

function triggerImportJSON() {
  const input = document.getElementById('json-import-input');
  input.value = '';
  input.click();
}

document.getElementById('json-import-input').addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || '{}'));
      if (!Array.isArray(parsed.pockets) || parsed.pockets.length === 0) {
        return showToast('File JSON không đúng định dạng Ví Túi Tiền');
      }
      state.pockets = parsed.pockets;
      state.categories = (Array.isArray(parsed.categories) && parsed.categories.length > 0)
        ? parsed.categories
        : cloneDefaultCategories();
      state.transactions = Array.isArray(parsed.transactions) ? parsed.transactions : [];
      state.recurring = Array.isArray(parsed.recurring) ? parsed.recurring : [];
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
    const cat = getCategoryById(t.categoryId).name.replace(/"/g, '""');
    const pk = getPocketName(t.pocketId).replace(/"/g, '""');
    const note = (t.note || '').replace(/"/g, '""');
    return `${t.date},${t.type},${t.amount},"${pk}","${cat}","${note}"`;
  }).join('\n');
  const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `chi-tieu-${todayISO()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Đã xuất file CSV');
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
// 9. BOOTSTRAP
// ============================================================================
document.querySelectorAll('.nav-tab').forEach(btn => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});
document.getElementById('btn-quick-add').addEventListener('click', () => openQuickAddModal('expense'));
document.getElementById('btn-open-settings').addEventListener('click', openSettingsModal);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persist().catch(() => {});
}

(async () => {
  const loaded = await loadStateAsync();
  if (!loaded) {
    seedSampleData();
  }
  render();
})();
