// Тесты слоя данных StudyCards (src/storage.js).
// Запуск: node --test tests/

const test = require('node:test');
const assert = require('node:assert/strict');

const storage = require('../src/storage.js');

function memoryStorage() {
  const map = new Map();
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: key => map.delete(key),
  };
}

test('createSet добавляет набор с обрезанным названием и пустым списком карточек', () => {
  const data = storage.emptyData();
  const result = storage.createSet(data, { title: '  Английский  ', description: '  Базовые слова ' });

  assert.equal(result.data.sets.length, 1);
  const set = result.data.sets[0];
  assert.equal(set.title, 'Английский');
  assert.equal(set.description, 'Базовые слова');
  assert.deepEqual(set.cards, []);
  assert.ok(set.id);
});

test('createSet отклоняет пустое название', () => {
  const data = storage.emptyData();
  assert.throws(() => storage.createSet(data, { title: '   ' }), /название/i);
});

test('save и load сохраняют данные и версию формата', () => {
  const mem = memoryStorage();
  const data = storage.createSet(storage.emptyData(), { title: 'История' }).data;

  storage.save(mem, data);
  const loaded = storage.load(mem);

  assert.equal(loaded.error, null);
  assert.equal(loaded.data.version, storage.CURRENT_VERSION);
  assert.equal(loaded.data.sets[0].title, 'История');
});

test('load на пустом хранилище возвращает пустые данные без ошибки', () => {
  const loaded = storage.load(memoryStorage());
  assert.equal(loaded.error, null);
  assert.deepEqual(loaded.data, storage.emptyData());
});

test('load не падает на повреждённом JSON и сообщает об ошибке', () => {
  const mem = memoryStorage();
  mem.setItem(storage.STORAGE_KEY, '{это не json');

  const loaded = storage.load(mem);

  assert.ok(loaded.error);
  assert.deepEqual(loaded.data, storage.emptyData());
});

test('validate отбраковывает данные с неверной структурой', () => {
  assert.equal(storage.validate({ version: 1, sets: 'нет' }).ok, false);
  assert.equal(storage.validate({ version: 1, sets: [] }).ok, true);
});

test('getSet находит набор по id и возвращает null для неизвестного id', () => {
  const data = storage.createSet(storage.emptyData(), { title: 'Космос' }).data;
  const id = data.sets[0].id;

  assert.equal(storage.getSet(data, id).title, 'Космос');
  assert.equal(storage.getSet(data, 'set-нет-такого'), null);
});

test('validate требует у карточки идентификатор, вопрос и ответ', () => {
  const data = storage.createSet(storage.emptyData(), { title: 'Космос' }).data;
  data.sets[0].cards.push({ id: 'card-1', front: 'Ближайшая звезда?', back: 'Солнце' });
  assert.equal(storage.validate(data).ok, true);

  data.sets[0].cards.push({ id: 'card-2', front: '   ', back: 'что-то' });
  const check = storage.validate(data);
  assert.equal(check.ok, false);
  assert.match(check.reason, /карточк/i);
});

test('createCard добавляет карточку в набор с обрезанными вопросом и ответом', () => {
  const data = storage.createSet(storage.emptyData(), { title: 'Космос' }).data;
  const setId = data.sets[0].id;

  const result = storage.createCard(data, setId, { front: '  Ближайшая звезда? ', back: '  Солнце ' });

  assert.equal(result.card.front, 'Ближайшая звезда?');
  assert.equal(result.card.back, 'Солнце');
  const set = storage.getSet(result.data, setId);
  assert.equal(set.cards.length, 1);
  assert.equal(set.cards[0].id, result.card.id);
});

test('createCard отклоняет пустые вопрос или ответ', () => {
  const data = storage.createSet(storage.emptyData(), { title: 'Космос' }).data;
  const setId = data.sets[0].id;

  assert.throws(() => storage.createCard(data, setId, { front: ' ', back: 'Солнце' }), /вопрос/i);
  assert.throws(() => storage.createCard(data, setId, { front: 'Звезда?', back: '' }), /ответ/i);
});

test('createCard отклоняет неизвестный набор и не портит данные', () => {
  const data = storage.createSet(storage.emptyData(), { title: 'Космос' }).data;
  assert.throws(() => storage.createCard(data, 'set-нет', { front: 'а', back: 'б' }), /набор/i);
});

test('deleteSet удаляет набор и не трогает остальные', () => {
  let data = storage.createSet(storage.emptyData(), { title: 'Космос' }).data;
  data = storage.createSet(data, { title: 'История' }).data;
  const idToDelete = data.sets[0].id;

  const result = storage.deleteSet(data, idToDelete);

  assert.equal(result.data.sets.length, 1);
  assert.equal(result.data.sets[0].title, 'История');
  assert.equal(storage.getSet(result.data, idToDelete), null);
});

test('deleteSet отклоняет неизвестный идентификатор', () => {
  const data = storage.createSet(storage.emptyData(), { title: 'Космос' }).data;
  assert.throws(() => storage.deleteSet(data, 'set-нет'), /набор/i);
});
