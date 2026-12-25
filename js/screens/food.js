import { h, go, replace } from '../dom.js';
import { state, today, addFood, changeFood, removeFood, putFoodBack } from '../store.js';
import { dayNumber, fromDayNumber } from '../rules.js';
import { totalOf, eatenBefore, mealOf, capital, toAmount } from '../food.js';
import { estimate } from '../estimate.js';
import { dateText, weekdayText, amountText } from '../words.js';
import { form, textField, numberField } from '../form.js';

let removed = null; // the last food removed here, so it can be put back
let meal = null; // what is being added: { date, text, busy, message, items, arrived }

const isDay = (date) => /^\d{4}-\d{2}-\d{2}$/.test(date) && fromDayNumber(dayNumber(date)) === date;
const link = (date, ...parts) => ['food', ...(parts.length || date !== today() ? [date] : []), ...parts].join('/');
const step = (date, by) => fromDayNumber(dayNumber(date) + by);

export function foodScreen(render, date = today(), page, id) {
  if (!isDay(date) || date > today()) return replace('food');
  if (page === 'add') return addScreen(render, date);
  if (page === 'numbers') return numbersScreen(date, id);
  if (page === 'check') return checkScreen(date, id);
  return dayScreen(render, date);
}

const foodRow = (food, onclick) => h('li', null, h('button', { class: 'row food', onclick },
  h('span', { class: 'name' }, capital(food.name), h('small', null, `${amountText(food.protein)} g protein`)),
  h('span', { class: 'value' }, amountText(food.calories))));

// ---------- one day ----------

function dayScreen(render, date) {
  const foods = state.foods.filter((f) => f.date === date).sort((a, b) => a.at - b.at);
  const eaten = totalOf(foods);
  const { calories, protein } = state.targets;
  const names = { [today()]: 'Today', [step(today(), -1)]: 'Yesterday' };
  const bar = (value, target, kind = '') => target && h('div', { class: `bar ${kind}` },
    h('i', { style: `transform: scaleX(${Math.min(1, value / target)})` }));
  const turn = (by, name) => h('button', {
    class: `arrow ${by < 0 ? 'before' : 'after'}`, 'aria-label': name, disabled: by > 0 && date === today(), onclick: () => go(link(step(date, by))),
  });

  return h('main', { class: 'screen eaten' },
    h('div', { class: 'top' }, h('span', null, 'Food'), h('span', null, dateText(date, today()))),
    h('div', { class: 'month' }, h('h1', { 'aria-live': 'polite' }, names[date] ?? weekdayText(date)),
      h('span', { class: 'arrows' }, turn(-1, 'Day before'), turn(1, 'Day after'))),
    h('div', { class: 'sum' },
      h('p', { class: 'calories' }, h('b', null, amountText(eaten.calories)), ' ', h('span', null, calories ? `of ${amountText(calories)} cal` : 'cal')),
      bar(eaten.calories, calories),
      h('p', { class: 'protein' }, h('b', null, `${amountText(eaten.protein)} g`), ' ', h('span', null, protein ? `of ${amountText(protein)} g protein` : 'protein')),
      bar(eaten.protein, protein, 'second')),
    h('div', { class: 'scroll' },
      !calories && !protein && h('button', { class: 'text', onclick: () => go('setup/targets') }, 'Set daily targets'),
      removed?.date === date && h('button', { class: 'text', onclick: () => { putFoodBack(removed); removed = null; render(); } }, 'Undo remove'),
      foods.length
        ? h('ul', null, foods.map((f) => foodRow(f, () => go(link(date, 'numbers', f.id)))))
        : h('p', { class: 'hint' }, date === today() ? 'Nothing yet today.' : 'Nothing logged this day.')),
    h('button', { class: 'main', onclick: () => go(link(date, 'add')) }, 'Add food'));
}

// ---------- adding ----------

// Smaller photos upload faster and cost less. 1280 pixels is plenty to see what is there.
async function shrink(file) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(image.width, image.height));
  const canvas = h('canvas', { width: Math.round(image.width * scale), height: Math.round(image.height * scale) });
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
}

function addScreen(render, date) {
  if (meal?.date !== date) meal = { date, text: '', busy: false, message: '', items: [], arrived: false };
  if (meal.arrived) {
    meal.arrived = false;
    return replace(link(date, 'check'));
  }
  const now = meal;
  const here = link(date, 'add');
  const hasKey = Boolean(state.apiKey);
  let added = false; // a double tap adds once

  const ask = async (file) => {
    if (now.busy) return;
    Object.assign(now, { busy: true, message: '' });
    render();
    try {
      now.items = await estimate({ text: now.text, photo: file && await shrink(file) }, state.apiKey);
      now.arrived = true;
    } catch (error) {
      now.message = error.forScreen ? error.message : 'That photo could not be opened';
      if (!error.forScreen) console.error(error);
    }
    now.busy = false;
    // An answer that comes after leaving this screen waits until it is opened again.
    if (meal === now && location.hash === `#${here}`) render();
  };
  const numbers = () => go(link(date, 'numbers'));
  const next = () => (hasKey ? now.text.trim() && ask() : numbers());

  const camera = h('input', {
    type: 'file', accept: 'image/*', capture: 'environment', hidden: true,
    onchange: () => camera.files[0] && ask(camera.files[0]),
  });
  const main = h('button', { class: 'main', onclick: next }, !hasKey ? 'Enter numbers' : now.busy ? 'Estimating' : 'Estimate');
  const again = h('div');
  const show = () => {
    main.disabled = now.busy || (hasKey && !now.text.trim());
    const foods = eatenBefore(state.foods, now.text);
    again.replaceChildren(...(foods.length ? [h('h2', null, 'Add again'), h('ul', null, foods.map((f) => foodRow(f, () => {
      if (added) return;
      added = true;
      addFood(date, f);
      meal = null;
      go(link(date));
    })))] : []));
  };
  show();

  return h('main', { class: 'screen adding' },
    h('div', { class: 'top' }, h('button', { class: 'back', onclick: () => go(link(date)) }, 'Food'),
      date !== today() && h('span', null, weekdayText(date))),
    h('h1', null, 'Add food'),
    h('div', { class: 'scroll' },
      h('label', { class: 'field' }, h('span', { class: 'label' }, 'What did you eat?'),
        h('textarea', {
          class: 'line', rows: 1, value: now.text, enterkeyhint: 'go', autocomplete: 'off',
          oninput: (e) => { now.text = e.target.value; show(); },
          onkeydown: (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); next(); } },
        })),
      h('p', { class: 'wrong', role: 'alert' }, now.message),
      hasKey
        ? h('div', { class: 'ways' },
            h('button', { class: 'text', disabled: now.busy, onclick: () => camera.click() }, 'Take a photo'),
            h('button', { class: 'text', onclick: numbers }, 'Enter numbers'))
        : h('p', { class: 'hint' }, 'Estimates from words or a photo need a Claude API key. ',
            h('button', { class: 'text', onclick: () => go('setup/key') }, 'Add key')),
      again),
    camera, main);
}

// ---------- checking an estimate ----------

function checkScreen(date, id) {
  const items = meal?.date === date ? meal.items : [];
  if (!items.length) return replace(link(date, 'add'));
  const item = items[id];
  if (item) {
    return foodForm({
      title: 'Fix food', food: item, back: [link(date, 'check'), 'Estimate'],
      onsave: (values) => Object.assign(item, values),
      onremove: () => items.splice(id, 1),
    });
  }
  const total = totalOf(items);
  let saved = false;

  return h('main', { class: 'screen' },
    h('div', { class: 'top' }, h('button', { class: 'back', onclick: () => go(link(date, 'add')) }, 'Add food'), h('span', null, 'Estimate')),
    h('h1', null, 'Look right?'),
    h('div', { class: 'scroll' },
      h('p', { class: 'hint' }, 'Tap anything to change it.'),
      h('ul', null, items.map((f, i) => foodRow(f, () => go(link(date, 'check', i))))),
      h('div', { class: 'total' }, h('span', null, 'Total'), h('span', null, `${amountText(total.calories)} cal`, h('small', null, `${amountText(total.protein)} g protein`)))),
    h('button', {
      class: 'main', onclick: () => {
        if (saved) return;
        saved = true;
        addFood(date, mealOf(items));
        meal = null;
        go(link(date));
      },
    }, 'Save'));
}

// ---------- entering or fixing numbers ----------

function foodForm({ title, food, onsave, onremove, back, next }) {
  const text = { name: food.name, calories: food.calories ?? '', protein: food.protein ?? '' };
  const number = (key, label, unit) => numberField(label, unit, text[key], (value) => (text[key] = value), '0');
  const noProtein = () => String(text.protein).trim() === '';

  return form(title, [
    textField('Name', text.name, (value) => (text.name = value)),
    number('calories', 'Calories', 'cal'),
    number('protein', 'Protein', 'g'),
    onremove && h('button', { class: 'text end', onclick: () => { onremove(); go(next ?? back[0]); } }, 'Remove'),
  ], () => onsave({ name: text.name.trim(), calories: toAmount(text.calories), protein: noProtein() ? 0 : toAmount(text.protein) }),
  () => text.name.trim() !== '' && toAmount(text.calories) !== null && (noProtein() || toAmount(text.protein) !== null), back, next);
}

function numbersScreen(date, id) {
  const food = id && state.foods.find((f) => f.id === id);
  if (id && !food) return replace(link(date));
  if (food) {
    return foodForm({
      title: 'Fix food', food, back: [link(date), 'Food'],
      onsave: (values) => changeFood(id, values),
      onremove: () => { removeFood(id); removed = food; },
    });
  }
  return foodForm({
    title: 'Enter numbers', food: { name: meal?.date === date ? meal.text.trim() : '' }, back: [link(date, 'add'), 'Add food'], next: link(date),
    onsave: (values) => { addFood(date, values); meal = null; },
  });
}
