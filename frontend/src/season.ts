// Change this value to "christmas" to restore the Christmas theme.
export const SEASONAL_THEME: "newyear" | "christmas" = "newyear";

export const isNewYear = SEASONAL_THEME === "newyear";

// Each entry keeps the original Christmas text beside its New Year replacement.
const newYearText = new Map<string, string>([
  ["Merry Christmas,", "Happy New Year 2027,"],
  ["Merry Christmas, everyone!", "Happy New Year 2027, everyone!"],
  ["Merry Christmas, tree!", "Happy New Year 2027, tree!"],
  ["MERRY CHRISTMAS, JK!", "HAPPY NEW YEAR 2027, JK!"],
  ["ANYTHING BUT AMONG US · DECEMBER 25 · CHRISTMAS EDITION", "ANYTHING BUT AMONG US · JANUARY 1 · NEW YEAR 2027"],
  ["Christmas together", "A new year together"],
  ["December 25, 2026", "January 1, 2027"],
  ["May your days be merry and bright", "Happy New Year 2027"],
  ["Wishing you a magical Christmas!", "Wishing you a wonderful 2027!"],
  ["THE LOBBY • CHRISTMAS 2026 • PLAYER #69", "THE LOBBY • NEW YEAR 2027 • PLAYER #69"],
  ["RU'S LITTLE WINTER NOOK", "RU'S LITTLE NEW YEAR NOOK"],
  ["DECEMBER MAGIC", "JANUARY 2027 MAGIC"],
  ["A quiet winter evening, a warm cup of coffee,", "A quiet New Year's evening, a warm cup of coffee,"],
  ["A PEACEFUL CHRISTMAS NIGHT", "A PEACEFUL NEW YEAR'S NIGHT"],
  ["WITH WARMTH THIS CHRISTMAS", "WITH WARMTH THIS NEW YEAR"],
  ["WINTER", "2027"],
  ["Mimi caught a snowflake! ❄️", "Mimi caught some confetti! 🎉"],
  ["Cookie wishes you Merry Christmas! 🎄", "Cookie wishes you a Happy New Year 2027! 🎆"],
  ["A magical little winter wonderland, made just for you.", "A sparkling new year celebration, made just for you."],
  ["season can bring!", "new year can bring!"],
  ["Made with love, snowflakes and tiny paws 🐾", "Made with love, confetti and tiny paws 🐾"],
  ["Welcome to the Winter Forest!", "Welcome to the New Year Adventure!"],
  ["🌲 Made with trees, dogs and Christmas magic 🐾", "✨ Made with starlight, dogs and New Year magic 🐾"],
  ["A Christmas in Your Era", "A New Year in Your Era"],
  ["🌲", "✨"],
  ["🎁", "🥂"],
]);

export function seasonal(christmas: string): string {
  if (!isNewYear) return christmas;
  const exact = newYearText.get(christmas);
  if (exact !== undefined) return exact;

  const result = christmas
    .replace(/MERRY CHRISTMAS/g, "HAPPY NEW YEAR 2027")
    .replace(/Merry Christmas/g, "Happy New Year 2027")
    .replace(/A Christmas/g, "A New Year")
    .replace(/CHRISTMAS/g, "NEW YEAR")
    .replace(/Christmas/g, "New Year")
    .replace(/WINTER_SCENE/g, "NEW_YEAR_SCENE")
    .replace(/🎄/gu, "🎆")
    .replace(/🌲/g, "✨")
    .replace(/❄️?/gu, "✦");
  return result;
}

document.documentElement.dataset.season = SEASONAL_THEME;
