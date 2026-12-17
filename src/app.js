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
    workspace: document.getElementById('sets-workspace'),
    setView: document.getElementById('set-view'),
    setViewTitle: document.getElementById('set-view-title'),
    setViewMeta: document.getElementById('set-view-meta'),
    setViewDescription: document.getElementById('set-view-description'),
    setCardsEmpty: document.getElementById('set-cards-empty'),
    setCardsList: document.getElementById('set-cards-list'),
    backToSets: document.getElementById('back-to-sets'),
    cardForm: document.getElementById('card-form'),
    cardFront: document.getElementById('card-front'),
    cardBack: document.getElementById('card-back'),
    cardFormError: document.getElementById('card-form-error'),
  };

  let state = storageApi.emptyData();
  let currentSetId = null;

  function pluralCards(n) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return n + ' карточка';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return n + ' карточки';
    return n + ' карточек';
  }

  function renderCards(set) {
    els.setCardsList.replaceChildren();
    els.setCardsEmpty.hidden = set.cards.length > 0;

    for (const card of set.cards) {
      const item = document.createElement('li');
      item.className = 'card-item';

      const front = document.createElement('p');
      front.className = 'card-front';
      front.textContent = card.front;

      const back = document.createElement('p');
      back.className = 'card-back';
      back.textContent = card.back;

      item.append(front, back);
      els.setCardsList.append(item);
    }
  }

  function renderSet() {
    const set = storageApi.getSet(state, currentSetId);
    if (!set) {
      currentSetId = null;
      render();
      return;
    }
    els.workspace.hidden = true;
    els.setView.hidden = false;
    els.setViewTitle.textContent = set.title;
    els.setViewMeta.textContent = pluralCards(set.cards.length);
    els.setViewDescription.textContent = set.description;
    els.setViewDescription.hidden = !set.description;
    renderCards(set);
  }

  function render() {
    if (currentSetId) {
      renderSet();
      return;
    }

    els.setView.hidden = true;
    els.workspace.hidden = false;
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

      const open = document.createElement('button');
      open.className = 'button button-quiet set-open';
      open.type = 'button';
      open.textContent = 'Открыть';
      open.addEventListener('click', () => {
        currentSetId = set.id;
        showForm(false);
        render();
      });

      const remove = document.createElement('button');
      remove.className = 'button button-danger set-delete';
      remove.type = 'button';
      remove.textContent = 'Удалить';
      remove.addEventListener('click', () => {
        if (!window.confirm('Удалить набор «' + set.title + '» вместе со всеми карточками?')) {
          return;
        }
        try {
          state = storageApi.deleteSet(state, set.id).data;
          persist();
          render();
        } catch (error) {
          els.storageError.textContent = error.message;
          els.storageError.hidden = false;
        }
      });

      item.append(body, meta, open, remove);
      els.list.append(item);
    }
  }

  els.backToSets.addEventListener('click', () => {
    currentSetId = null;
    render();
  });

  els.cardForm.addEventListener('submit', (event) => {
    event.preventDefault();
    els.cardFormError.hidden = true;
    try {
      const result = storageApi.createCard(state, currentSetId, {
        front: els.cardFront.value,
        back: els.cardBack.value,
      });
      state = result.data;
      persist();
      els.cardFront.value = '';
      els.cardBack.value = '';
      render();
      els.cardFront.focus();
    } catch (error) {
      els.cardFormError.textContent = error.message;
      els.cardFormError.hidden = false;
    }
  });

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
