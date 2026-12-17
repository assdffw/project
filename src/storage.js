// Слой данных StudyCards: версионированное хранилище наборов и карточек.
// Работает и в браузере (window.StudyCardsStorage), и в Node.js (require).

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.StudyCardsStorage = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STORAGE_KEY = 'studycards.data';
  const CURRENT_VERSION = 1;

  function emptyData() {
    return { version: CURRENT_VERSION, sets: [] };
  }

  function isNonEmptyString(value) {
    return typeof value === 'string' && value.trim().length > 0;
  }

  function validate(data) {
    if (!data || typeof data !== 'object') return { ok: false, reason: 'данные не являются объектом' };
    if (data.version !== CURRENT_VERSION) return { ok: false, reason: 'неизвестная версия формата' };
    if (!Array.isArray(data.sets)) return { ok: false, reason: 'поле sets должно быть массивом' };
    for (const set of data.sets) {
      if (!set || typeof set !== 'object') return { ok: false, reason: 'набор должен быть объектом' };
      if (!isNonEmptyString(set.id)) return { ok: false, reason: 'у набора нет идентификатора' };
      if (!isNonEmptyString(set.title)) return { ok: false, reason: 'у набора нет названия' };
      if (!Array.isArray(set.cards)) return { ok: false, reason: 'поле cards должно быть массивом' };
      for (const card of set.cards) {
        if (!card || typeof card !== 'object') return { ok: false, reason: 'карточка должна быть объектом' };
        if (!isNonEmptyString(card.id)) return { ok: false, reason: 'у карточки нет идентификатора' };
        if (!isNonEmptyString(card.front)) return { ok: false, reason: 'у карточки нет вопроса' };
        if (!isNonEmptyString(card.back)) return { ok: false, reason: 'у карточки нет ответа' };
      }
    }
    return { ok: true, reason: null };
  }

  function makeId() {
    return 'set-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function createSet(data, input) {
    const title = typeof input.title === 'string' ? input.title.trim() : '';
    if (!title) {
      throw new Error('Название набора обязательно');
    }
    const description = typeof input.description === 'string' ? input.description.trim() : '';
    const set = { id: makeId(), title, description, cards: [], createdAt: new Date().toISOString() };
    return { data: { ...data, sets: [...data.sets, set] }, set };
  }

  function getSet(data, id) {
    return data.sets.find((set) => set.id === id) || null;
  }

  function makeCardId() {
    return 'card-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function createCard(data, setId, input) {
    const set = getSet(data, setId);
    if (!set) {
      throw new Error('Набор не найден');
    }
    const front = typeof input.front === 'string' ? input.front.trim() : '';
    const back = typeof input.back === 'string' ? input.back.trim() : '';
    if (!front) {
      throw new Error('Вопрос обязателен');
    }
    if (!back) {
      throw new Error('Ответ обязателен');
    }
    const card = { id: makeCardId(), front, back };
    const sets = data.sets.map((item) =>
      item.id === setId ? { ...item, cards: [...item.cards, card] } : item);
    return { data: { ...data, sets }, card };
  }

  function deleteSet(data, id) {
    const set = getSet(data, id);
    if (!set) {
      throw new Error('Набор не найден');
    }
    return { data: { ...data, sets: data.sets.filter((item) => item.id !== id) }, set };
  }

  function save(storage, data) {
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function load(storage) {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return { data: emptyData(), error: null };
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      return { data: emptyData(), error: 'Сохранённые данные повреждены и не читаются' };
    }
    const check = validate(parsed);
    if (!check.ok) {
      return { data: emptyData(), error: 'Сохранённые данные имеют неверную структуру: ' + check.reason };
    }
    return { data: parsed, error: null };
  }

  return { STORAGE_KEY, CURRENT_VERSION, emptyData, validate, createSet, getSet, createCard, deleteSet, save, load };
});
