import readings from "@/data/pinyin.json";

export function normalizeSearch(text: string) {
  return text.toLowerCase().replace(/[\s'’]/g, "");
}

const index = new Map(Object.entries(readings).map(([name, reading]) => {
  const syllables = reading.split(" ");
  return [name, [syllables.join(""), syllables.map(part => part[0]).join("")]];
}));

// 优先显示完整站名、全拼或首字母精确匹配的结果。
export function stationScore(name: string, keyword: string) {
  if (!keyword) return 1;
  const keys = [name.toLowerCase(), ...(index.get(name) ?? [])];
  if (keys.includes(keyword)) return 3;
  if (keys.some(key => key.startsWith(keyword))) return 2;
  return keys.some(key => key.includes(keyword)) ? 1 : 0;
}
