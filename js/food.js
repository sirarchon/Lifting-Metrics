// The sums and lists behind the Food screen. No screens or storage here, so
// tests/food.test.js can check them alone.

export const totalOf = (foods) => ({
  calories: foods.reduce((sum, f) => sum + f.calories, 0),
  protein: foods.reduce((sum, f) => sum + f.protein, 0),
});

// Foods eaten before, most often first, each with its latest numbers.
export function eatenBefore(foods, search = '', most = 20) {
  const known = new Map();
  for (const food of [...foods].sort((a, b) => a.at - b.at)) {
    const key = food.name.toLowerCase();
    known.set(key, { food, times: (known.get(key)?.times ?? 0) + 1 });
  }
  const words = search.trim().toLowerCase();
  return [...known]
    .filter(([key]) => key.includes(words))
    .map(([, value]) => value)
    .sort((a, b) => b.times - a.times || b.food.at - a.food.at)
    .slice(0, most)
    .map(({ food }) => food);
}

export const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// Several foods saved as one meal: "2 eggs, 2 slices of toast and banana".
export function mealOf(items) {
  const names = items.map((item) => item.name);
  const name = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
  return { name: capital(name), ...totalOf(items) };
}

// Reads a whole number of zero or more, or null when the box is empty or makes no sense.
export function toAmount(text) {
  const n = Number(String(text).trim().replace(/,(?=\d{3}\b)/g, '').replace(',', '.'));
  return String(text).trim() && Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}
