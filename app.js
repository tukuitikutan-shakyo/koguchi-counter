const DENOMINATIONS = [
  { value: 10000, label: '¥10,000', type: 'bill' },
  { value: 5000,  label: '¥5,000',  type: 'bill' },
  { value: 1000,  label: '¥1,000',  type: 'bill' },
  { value: 500,   label: '¥500',    type: 'coin' },
  { value: 100,   label: '¥100',    type: 'coin' },
  { value: 50,    label: '¥50',     type: 'coin' },
  { value: 10,    label: '¥10',     type: 'coin' },
  { value: 5,     label: '¥5',      type: 'coin' },
  { value: 1,     label: '¥1',      type: 'coin' }
];

const STORAGE_KEY = 'koguchi_counter_data_v2';

let state = {
  counts: {},
  floatAmount: 0,
  showPlus10: false
};

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      state.counts = parsed.counts || {};
      state.floatAmount = Number(parsed.floatAmount) || 0;
      state.showPlus10 = Boolean(parsed.showPlus10);
    }
  } catch (e) {}
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {}
}

function formatYen(num) {
  return '¥' + num.toLocaleString('ja-JP');
}

function renderList() {
  const billList = document.getElementById('billList');
  const coinList = document.getElementById('coinList');
  billList.innerHTML = '';
  coinList.innerHTML = '';

  DENOMINATIONS.forEach((denom) => {
    const count = state.counts[denom.value] || 0;
    const row = document.createElement('div');
    row.className = 'denom-row';

    row.innerHTML = `
      <div class="denom-label">${denom.label}</div>
      <div class="denom-controls">
        <button type="button" class="btn-step" data-action="dec" data-val="${denom.value}" aria-label="${denom.label}を1枚減らす">−</button>
        <input type="number" class="count-input" inputmode="numeric" pattern="[0-9]*" min="0"
          data-val="${denom.value}" value="${count === 0 ? '' : count}" placeholder="0" aria-label="${denom.label}の枚数">
        <button type="button" class="btn-step" data-action="inc" data-val="${denom.value}" aria-label="${denom.label}を1枚増やす">＋</button>
        <button type="button" class="btn-plus10" data-action="inc10" data-val="${denom.value}" aria-label="${denom.label}を10枚増やす">+10</button>
      </div>
      <div class="denom-subtotal ${count === 0 ? 'is-zero' : ''}" id="sub-${denom.value}">
        ${formatYen(denom.value * count)}
      </div>
    `;

    if (denom.type === 'bill') {
      billList.appendChild(row);
    } else {
      coinList.appendChild(row);
    }
  });

  const floatInput = document.getElementById('floatInput');
  floatInput.value = state.floatAmount === 0 ? '' : state.floatAmount;
  if (state.floatAmount > 0) {
    document.getElementById('floatDetails').open = true;
  }

  document.body.classList.toggle('show-plus10', state.showPlus10);
  document.getElementById('quickModeBtn').setAttribute('aria-pressed', String(state.showPlus10));
}

function updateTotals() {
  let billTotal = 0;
  let coinTotal = 0;

  DENOMINATIONS.forEach((denom) => {
    const count = state.counts[denom.value] || 0;
    const subtotal = denom.value * count;

    if (denom.type === 'bill') {
      billTotal += subtotal;
    } else {
      coinTotal += subtotal;
    }

    const subEl = document.getElementById(`sub-${denom.value}`);
    if (subEl) {
      subEl.textContent = formatYen(subtotal);
      subEl.classList.toggle('is-zero', count === 0);
    }
  });

  const grandTotal = billTotal + coinTotal;
  const netTotal = grandTotal - state.floatAmount;
  const formattedNet = (netTotal < 0 ? '-' : '') + formatYen(Math.abs(netTotal));

  document.getElementById('grandTotal').textContent = formatYen(grandTotal);
  document.getElementById('billTotal').textContent = formatYen(billTotal);
  document.getElementById('coinTotal').textContent = formatYen(coinTotal);

  const netEl = document.getElementById('netTotal');
  const netBadgeEl = document.getElementById('netTotalBadge');
  netEl.textContent = formattedNet;
  netBadgeEl.textContent = formattedNet;
  netEl.style.color = netTotal < 0 ? 'var(--danger)' : 'var(--text-main)';
  netBadgeEl.style.color = netTotal < 0 ? 'var(--danger)' : 'var(--text-main)';

  saveState();
}

function updateCount(denomValue, newCount) {
  const safeCount = Math.max(0, Math.floor(Number(newCount) || 0));
  state.counts[denomValue] = safeCount;

  const inputEl = document.querySelector(`.count-input[data-val="${denomValue}"]`);
  if (inputEl && document.activeElement !== inputEl) {
    inputEl.value = safeCount === 0 ? '' : safeCount;
  }

  updateTotals();
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => {
    toast.classList.remove('show');
  }, 1800);
}

function copySummary() {
  const now = new Date();
  const timestamp = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  let grandTotal = 0;
  const lines = [`【小口現金集計】${timestamp}`];

  DENOMINATIONS.forEach((denom) => {
    const count = state.counts[denom.value] || 0;
    const sub = denom.value * count;
    grandTotal += sub;
    lines.push(`${denom.value.toLocaleString()}円 × ${count}枚 = ${sub.toLocaleString()}円`);
  });

  lines.push('------------------');
  lines.push(`合計：${grandTotal.toLocaleString()}円`);

  if (state.floatAmount > 0) {
    const net = grandTotal - state.floatAmount;
    lines.push(`準備金：${state.floatAmount.toLocaleString()}円`);
    lines.push(`差引売上：${net.toLocaleString()}円`);
  }

  const text = lines.join('\n');
  navigator.clipboard.writeText(text).then(() => {
    showToast('集計結果をコピーしました');
  }).catch(() => {
    showToast('コピーに失敗しました');
  });
}

document.addEventListener('DOMContentLoaded', () => {
  loadState();
  renderList();
  updateTotals();

  document.body.addEventListener('click', (e) => {
    const stepBtn = e.target.closest('.btn-step, .btn-plus10');
    if (stepBtn) {
      const val = Number(stepBtn.dataset.val);
      const action = stepBtn.dataset.action;
      const current = state.counts[val] || 0;
      let next = current;
      if (action === 'inc') next = current + 1;
      if (action === 'inc10') next = current + 10;
      if (action === 'dec') next = Math.max(0, current - 1);
      updateCount(val, next);
      return;
    }

    const presetBtn = e.target.closest('.btn-preset');
    if (presetBtn) {
      const amount = Number(presetBtn.dataset.float) || 0;
      state.floatAmount = amount;
      document.getElementById('floatInput').value = amount;
      updateTotals();
    }
  });

  document.body.addEventListener('focusin', (e) => {
    if (e.target.classList.contains('count-input') || e.target.id === 'floatInput') {
      e.target.select();
    }
  });

  document.body.addEventListener('input', (e) => {
    if (e.target.classList.contains('count-input')) {
      const val = Number(e.target.dataset.val);
      updateCount(val, e.target.value);
    } else if (e.target.id === 'floatInput') {
      state.floatAmount = Math.max(0, Math.floor(Number(e.target.value) || 0));
      updateTotals();
    }
  });

  document.getElementById('quickModeBtn').addEventListener('click', () => {
    state.showPlus10 = !state.showPlus10;
    document.body.classList.toggle('show-plus10', state.showPlus10);
    document.getElementById('quickModeBtn').setAttribute('aria-pressed', String(state.showPlus10));
    saveState();
  });

  document.getElementById('resetBtn').addEventListener('click', () => {
    if (confirm('入力した枚数と準備金をすべて0にリセットしますか？')) {
      state.counts = {};
      state.floatAmount = 0;
      renderList();
      updateTotals();
      showToast('リセットしました');
    }
  });

  document.getElementById('copyBtn').addEventListener('click', copySummary);

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
});
