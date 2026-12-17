// UI StudyCards: главная страница со списком наборов и формой создания.

(function () {
  'use strict';

  const storageApi = window.StudyCardsStorage;

  const els = {
    toggleForm: document.getElementById('toggle-form'),
    form: document.getElementById('set-form'),
    title: document.getElementById('set-title'),
    description: document.getElementById('set-description'),
    cancel: document.getElementById('cancel-form'),
    formError: document.getElementById('form-error'),
    storageError: document.getElementById('storage-error'),
    empty: document.getElementById('sets-empty'),
    list: document.getElementById('sets-list'),
  };

  let state = storageApi.emptyData();

  function pluralCards(n) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return n + ' карточка';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return n + ' карточки';
    return n + ' карточек';
  }

  function render() {
    els.list.replaceChildren();
    const sets = state.sets;

    els.empty.hidden = sets.length > 0;

    for (const set of sets) {
      const item = document.createElement('li');
      item.className = 'set-card';

      const body = document.createElement('div');
      const title = document.createElement('h3');
      title.className = 'set-title';
      title.textContent = set.title;
      body.append(title);

      if (set.description) {
        const desc = document.createElement('p');
        desc.className = 'set-description';
        desc.textContent = set.description;
        body.append(desc);
      }

      const meta = document.createElement('span');
      meta.className = 'set-meta';
      meta.textContent = pluralCards(set.cards.length);

      item.append(body, meta);
      els.list.append(item);
    }
  }

  function persist() {
    storageApi.save(window.localStorage, state);
  }

  function showForm(show) {
    els.form.hidden = !show;
    els.toggleForm.setAttribute('aria-expanded', String(show));
    els.formError.hidden = true;
    if (show) {
      els.title.value = '';
      els.description.value = '';
      els.title.focus();
    }
  }

  els.toggleForm.addEventListener('click', () => {
    showForm(els.form.hidden);
  });

  els.cancel.addEventListener('click', () => showForm(false));

  els.form.addEventListener('submit', (event) => {
    event.preventDefault();
    els.formError.hidden = true;
    try {
      const result = storageApi.createSet(state, {
        title: els.title.value,
        description: els.description.value,
      });
      state = result.data;
      persist();
      render();
      showForm(false);
    } catch (error) {
      els.formError.textContent = error.message;
      els.formError.hidden = false;
      els.title.focus();
    }
  });

  const loaded = storageApi.load(window.localStorage);
  state = loaded.data;
  if (loaded.error) {
    els.storageError.textContent = loaded.error + '. Начато с чистого листа.';
    els.storageError.hidden = false;
  }
  render();
})();
