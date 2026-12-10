(() => {
  'use strict';

  const form = document.getElementById('expense-form');
  const formPanel = form.closest('.panel');
  const formTitle = document.querySelector('[data-testid="form-title"]');
  const rowsEl = document.getElementById('expense-rows');
  const emptyEl = document.querySelector('[data-testid="empty-state"]');
  const tableEl = document.querySelector('[data-testid="expense-table"]');
  const totalEl = document.querySelector('[data-testid="total-amount"]');
  const countEl = document.querySelector('[data-testid="expense-count"]');
  const submitBtn = document.querySelector('[data-testid="btn-submit"]');
  const cancelBtn = document.querySelector('[data-testid="btn-cancel"]');
  const formMessage = document.querySelector('[data-testid="form-message"]');
  const toastEl = document.querySelector('[data-testid="toast"]');
  const categorySelect = document.getElementById('category');

  const money = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  let editingId = null;
  let toastTimer = null;

  const todayIso = () => {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };

  async function api(path, options = {}) {
    const res = await fetch(`/api${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    if (res.status === 204) return null;
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || 'Request failed.');
      err.fields = data.fields || null;
      throw err;
    }
    return data;
  }

  function showToast(message, isError = false) {
    toastEl.textContent = message;
    toastEl.classList.toggle('error', isError);
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 3000);
  }

  function clearErrors() {
    form.querySelectorAll('[data-error-for]').forEach((el) => { el.hidden = true; el.textContent = ''; });
    form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    formMessage.hidden = true;
    formMessage.textContent = '';
  }

  function showFieldErrors(fields) {
    Object.entries(fields).forEach(([name, message]) => {
      const el = form.querySelector(`[data-error-for="${name}"]`);
      const input = form.elements[name];
      if (el) { el.textContent = message; el.hidden = false; }
      if (input) input.setAttribute('aria-invalid', 'true');
    });
  }

  function resetForm() {
    editingId = null;
    form.reset();
    form.elements.date.value = todayIso();
    clearErrors();
    formTitle.textContent = 'Add an expense';
    submitBtn.textContent = 'Add expense';
    cancelBtn.hidden = true;
    formPanel.classList.remove('editing');
  }

  function startEdit(expense) {
    editingId = expense.id;
    clearErrors();
    form.elements.amount.value = expense.amount;
    form.elements.date.value = expense.date;
    form.elements.category.value = expense.category;
    form.elements.description.value = expense.description;
    formTitle.textContent = 'Edit expense';
    submitBtn.textContent = 'Save changes';
    cancelBtn.hidden = false;
    formPanel.classList.add('editing');
    form.elements.amount.focus();
    renderRowsHighlight();
  }

  function renderRowsHighlight() {
    rowsEl.querySelectorAll('tr').forEach((tr) => {
      tr.classList.toggle('being-edited', Number(tr.dataset.id) === editingId);
    });
  }

  function cell(text, className) {
    const td = document.createElement('td');
    td.textContent = text;
    if (className) td.className = className;
    return td;
  }

  function actionButton(label, testId, className, onClick) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `btn small ${className}`.trim();
    btn.textContent = label;
    btn.dataset.testid = testId;
    btn.addEventListener('click', onClick);
    return btn;
  }

  function renderExpenses(expenses) {
    rowsEl.replaceChildren();
    expenses.forEach((e) => {
      const tr = document.createElement('tr');
      tr.dataset.id = e.id;
      tr.dataset.testid = 'expense-row';
      tr.append(
        cell(e.date),
        cell(e.category),
        cell(e.description || '—'),
        cell(money.format(e.amount), 'num')
      );
      const actions = document.createElement('td');
      actions.className = 'row-actions';
      actions.append(
        actionButton('Edit', 'btn-edit', '', () => startEdit(e)),
        ' ',
        actionButton('Delete', 'btn-delete', 'danger', () => deleteExpense(e))
      );
      tr.append(actions);
      rowsEl.append(tr);
    });
    const isEmpty = expenses.length === 0;
    emptyEl.hidden = !isEmpty;
    tableEl.hidden = isEmpty;
    renderRowsHighlight();
  }

  async function refresh() {
    const [expenses, summary] = await Promise.all([api('/expenses'), api('/summary')]);
    renderExpenses(expenses);
    totalEl.textContent = money.format(summary.total);
    countEl.textContent = `${summary.count} ${summary.count === 1 ? 'expense' : 'expenses'}`;
  }

  async function deleteExpense(expense) {
    const label = expense.description || expense.category;
    if (!window.confirm(`Delete "${label}" (${money.format(expense.amount)})?`)) return;
    try {
      await api(`/expenses/${expense.id}`, { method: 'DELETE' });
      if (editingId === expense.id) resetForm();
      await refresh();
      showToast('Expense deleted.');
    } catch (err) {
      showToast(err.message, true);
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearErrors();
    const payload = {
      amount: form.elements.amount.value,
      date: form.elements.date.value,
      category: form.elements.category.value,
      description: form.elements.description.value,
    };
    const wasEditing = editingId !== null;
    submitBtn.disabled = true;
    try {
      if (wasEditing) {
        await api(`/expenses/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await api('/expenses', { method: 'POST', body: JSON.stringify(payload) });
      }
      resetForm();
      await refresh();
      showToast(wasEditing ? 'Changes saved.' : 'Expense added.');
    } catch (err) {
      if (err.fields) {
        showFieldErrors(err.fields);
      } else {
        formMessage.textContent = err.message;
        formMessage.hidden = false;
      }
    } finally {
      submitBtn.disabled = false;
    }
  });

  cancelBtn.addEventListener('click', resetForm);

  async function init() {
    try {
      const categories = await api('/categories');
      categories.forEach((name) => {
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        categorySelect.append(opt);
      });
      resetForm();
      await refresh();
    } catch (err) {
      showToast('Could not load expenses. Is the server running?', true);
    }
  }

  init();
})();
