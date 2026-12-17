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
