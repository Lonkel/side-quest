// categories.js

const reportId = new URLSearchParams(window.location.search).get('report_id');

if (!reportId) {
  alert('Kein Bericht ausgewählt.');
  window.location.href = '/index.html';
}

const DEFAULT_ICON = '📌';
const DEFAULT_COLOR = '#32b8c6';

const EMOJIS = [
  '🛒','🍽️','☕','🍕','🍺','🥦','🏠','💡','🔌','📱',
  '💻','🎮','🎬','🎵','📚','✈️','🚗','⛽','🚆','🚲',
  '👕','👟','💄','💊','🏥','🏋️','⚽','🎁','🐶','👶',
  '🎓','💼','💰','💳','📈','🏦','🔁','🧾','🛠️','📌'
];

let categories = [];
let isMutating = false;

// ===== HILFSFUNKTIONEN =====

function $(id) {
  return document.getElementById(id);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeKey(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_]/g, '');
}

function normalizeColor(raw) {
  return /^#[0-9a-fA-F]{6}$/.test(raw || '') ? raw : DEFAULT_COLOR;
}

// ===== EMOJI PICKER =====

function closeEmojiPicker() {
  const picker = $('emojiPicker');
  if (picker) picker.remove();
}

function openEmojiPicker() {
  const input = $('newIcon');
  if (!input) return;

  closeEmojiPicker();

  const picker = document.createElement('div');
  picker.id = 'emojiPicker';

  const rect = input.getBoundingClientRect();
  picker.style.cssText = `
    position: fixed;
    top: ${Math.min(rect.bottom + 6, window.innerHeight - 260)}px;
    left: ${Math.max(8, Math.min(rect.left, window.innerWidth - 320))}px;
    width: 304px;
    display: grid;
    grid-template-columns: repeat(10, 1fr);
    gap: 4px;
    padding: 10px;
    background-color: var(--color-surface);
    border: 1px solid rgba(94, 82, 64, 0.3);
    border-radius: 8px;
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35);
    z-index: 1000;
  `;

  picker.innerHTML = EMOJIS.map(emoji => `
    <button
      type="button"
      data-emoji="${emoji}"
      style="font-size: 20px; padding: 4px; border: none; border-radius: 6px; background: transparent; cursor: pointer;"
    >${emoji}</button>
  `).join('');

  picker.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-emoji]');
    if (!btn) return;
    input.value = btn.dataset.emoji;
    closeEmojiPicker();
  });

  document.body.appendChild(picker);
}

document.addEventListener('mousedown', (e) => {
  const picker = $('emojiPicker');
  if (!picker) return;
  if (picker.contains(e.target) || e.target.id === 'newIcon') return;
  closeEmojiPicker();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeEmojiPicker();
});

// ===== INIT =====

window.addEventListener('DOMContentLoaded', () => {
  const backBtn = $('backBtn');
  const addBtn = $('addCategoryBtn');
  const newIcon = $('newIcon');
  const tbody = $('categoryTable');

  if (backBtn) {
    backBtn.addEventListener('click', () => {
      window.location.href = `/report.html?report_id=${encodeURIComponent(reportId)}`;
    });
  }

  if (addBtn) addBtn.addEventListener('click', addCategory);

  if (newIcon) {
    newIcon.addEventListener('focus', openEmojiPicker);
    newIcon.addEventListener('click', openEmojiPicker);
  }

  ['newKey', 'newName'].forEach(id => {
    const el = $(id);
    if (!el) return;
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addCategory();
      }
    });
  });

  if (tbody) {
    tbody.addEventListener('change', handleTableChange);
    tbody.addEventListener('click', handleTableClick);
  }

  loadCategories();
});

// ===== LADEN =====

async function loadCategories() {
  try {
    const { data, error } = await db
      .from('categories')
      .select('*')
      .eq('report_id', reportId)
      .order('created_at', { ascending: true });

    if (error) throw error;

    categories = data || [];
    renderCategories();
  } catch (error) {
    console.error('Fehler beim Laden der Kategorien:', error);
    alert('Fehler beim Laden der Kategorien: ' + error.message);
  }
}

// ===== RENDERN =====

function renderCategories() {
  const tbody = $('categoryTable');
  if (!tbody) return;

  if (!categories.length) {
    tbody.innerHTML =
      '<tr><td colspan="5" class="empty-message">Keine Kategorien angelegt.</td></tr>';
    return;
  }

  const inputStyle =
    'width: 100%; padding: 6px 8px; border: 1px solid rgba(94, 82, 64, 0.2); ' +
    'border-radius: 6px; background-color: var(--color-surface); color: var(--color-text);';

  tbody.innerHTML = categories.map(cat => `
    <tr data-id="${escapeHtml(cat.id)}">
      <td class="icon-cell">
        <input
          type="text"
          data-field="icon"
          value="${escapeHtml(cat.icon || DEFAULT_ICON)}"
          maxlength="8"
          style="width: 56px; padding: 6px 4px; text-align: center; font-size: 18px; border: 1px solid rgba(94, 82, 64, 0.2); border-radius: 6px; background-color: var(--color-surface); color: var(--color-text);"
        />
      </td>
      <td>
        <input
          type="text"
          value="${escapeHtml(cat.key)}"
          readonly
          title="Der Key ist fest, weil bestehende Ausgaben darüber verknüpft sind."
          style="${inputStyle} opacity: 0.6; cursor: not-allowed;"
        />
      </td>
      <td>
        <input
          type="text"
          data-field="name"
          value="${escapeHtml(cat.name)}"
          style="${inputStyle}"
        />
      </td>
      <td>
        <input
          type="color"
          data-field="color"
          value="${escapeHtml(normalizeColor(cat.color))}"
          style="width: 48px; height: 32px; padding: 0; border: none; background: none; cursor: pointer;"
        />
      </td>
      <td>
        <div class="actions">
          <button type="button" class="btn-delete" data-action="delete">Löschen</button>
        </div>
      </td>
    </tr>
  `).join('');
}

// ===== HINZUFÜGEN =====

async function addCategory() {
  if (isMutating) return;

  const iconEl = $('newIcon');
  const keyEl = $('newKey');
  const nameEl = $('newName');
  const colorEl = $('newColor');

  if (!keyEl || !nameEl) {
    alert('Formularfelder nicht gefunden (newKey, newName).');
    return;
  }

  const name = nameEl.value.trim();
  const key = normalizeKey(keyEl.value || name);
  const icon = (iconEl && iconEl.value.trim()) || DEFAULT_ICON;
  const color = normalizeColor(colorEl ? colorEl.value : DEFAULT_COLOR);

  if (!name || !key) {
    alert('Bitte Name und Key ausfüllen.');
    return;
  }

  if (categories.some(c => c.key === key)) {
    alert(`Der Key "${key}" existiert bereits.`);
    return;
  }

  isMutating = true;
  const addBtn = $('addCategoryBtn');
  if (addBtn) addBtn.disabled = true;

  try {
    const { data, error } = await db
      .from('categories')
      .insert({ report_id: reportId, key, name, icon, color })
      .select()
      .single();

    if (error) throw error;

    categories.push(data);
    renderCategories();

    if (iconEl) iconEl.value = '';
    keyEl.value = '';
    nameEl.value = '';
    if (colorEl) colorEl.value = DEFAULT_COLOR;
  } catch (error) {
    console.error('Fehler beim Hinzufügen:', error);
    alert('Fehler beim Hinzufügen: ' + error.message);
  } finally {
    isMutating = false;
    if (addBtn) addBtn.disabled = false;
  }
}

// ===== ÄNDERN =====

function handleTableChange(e) {
  const input = e.target.closest('input[data-field]');
  if (!input) return;

  const row = input.closest('tr');
  if (!row) return;

  updateCategory(row.dataset.id, input.dataset.field, input.value);
}

async function updateCategory(id, field, value) {
  if (!['icon', 'name', 'color'].includes(field)) return;

  const cat = categories.find(c => String(c.id) === String(id));
  if (!cat) return;

  let newValue = String(value).trim();

  if (field === 'name' && !newValue) {
    alert('Der Name darf nicht leer sein.');
    renderCategories();
    return;
  }
  if (field === 'icon' && !newValue) newValue = DEFAULT_ICON;
  if (field === 'color') newValue = normalizeColor(newValue);

  const previous = cat[field];
  cat[field] = newValue;

  try {
    const { error } = await db
      .from('categories')
      .update({ [field]: newValue })
      .eq('id', cat.id);

    if (error) throw error;
  } catch (error) {
    console.error('Fehler beim Aktualisieren:', error);
    alert('Fehler beim Aktualisieren: ' + error.message);
    cat[field] = previous;
    renderCategories();
  }
}

// ===== LÖSCHEN =====

function handleTableClick(e) {
  const button = e.target.closest('button[data-action="delete"]');
  if (!button) return;

  const row = button.closest('tr');
  if (!row) return;

  deleteCategory(row.dataset.id);
}

async function deleteCategory(id) {
  const cat = categories.find(c => String(c.id) === String(id));
  if (!cat) return;

  if (!confirm(`Kategorie "${cat.name}" wirklich löschen? Bestehende Ausgaben mit dem Key "${cat.key}" verlieren ihre Zuordnung.`)) {
    return;
  }

  if (isMutating) return;
  isMutating = true;

  try {
    const { error } = await db
      .from('categories')
      .delete()
      .eq('id', cat.id);

    if (error) throw error;

    categories = categories.filter(c => String(c.id) !== String(id));
    renderCategories();
  } catch (error) {
    console.error('Fehler beim Löschen:', error);
    alert('Fehler beim Löschen: ' + error.message);
  } finally {
    isMutating = false;
  }
}
