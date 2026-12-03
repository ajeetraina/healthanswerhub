export const toolDefinitions = [
  {
    slug: "bmi-calculator",
    title: "BMI calculator",
    description: "Calculate adult body mass index in metric or imperial units.",
    icon: "scale",
  },
  {
    slug: "hba1c-to-average-glucose",
    title: "HbA1c to average glucose",
    description: "Convert HbA1c percentage into estimated average glucose.",
    icon: "droplet",
  },
  {
    slug: "blood-glucose-converter",
    title: "Blood glucose unit converter",
    description: "Convert between mg/dL and mmol/L without interpreting a diagnosis.",
    icon: "arrows",
  },
  {
    slug: "blood-pressure-guide",
    title: "Blood pressure reading guide",
    description: "Understand the two numbers using American Heart Association categories.",
    icon: "heart",
  },
  {
    slug: "glycemic-index-explorer",
    title: "Glycemic index food explorer",
    description: "Compare sourced GI estimates for everyday foods.",
    icon: "apple",
  },
] as const;
export type ToolSlug = (typeof toolDefinitions)[number]["slug"];
export function bmi(weightKg: number, heightCm: number) {
  if (!Number.isFinite(weightKg) || !Number.isFinite(heightCm) || weightKg <= 0 || heightCm <= 0)
    return null;
  const result = weightKg / (heightCm / 100) ** 2;
  return Number.isFinite(result) && result > 0 ? result : null;
}
export function bmiCategory(value: number) {
  return value < 18.5
    ? "Underweight"
    : value < 25
      ? "Healthy weight"
      : value < 30
        ? "Overweight"
        : "Obesity";
}
export function averageGlucose(a1c: number) {
  if (!Number.isFinite(a1c) || a1c < 4 || a1c > 15) return null;
  return 28.7 * a1c - 46.7;
}
export function glucoseConvert(value: number, from: "mg/dL" | "mmol/L") {
  if (!Number.isFinite(value) || value <= 0) return null;
  const result = from === "mg/dL" ? value / 18 : value * 18;
  return Number.isFinite(result) && result > 0 ? result : null;
}
export function bloodPressureCategory(systolic: number, diastolic: number) {
  if (
    ![systolic, diastolic].every(Number.isFinite) ||
    systolic <= 0 ||
    diastolic <= 0 ||
    systolic <= diastolic
  )
    return null;
  if (systolic >= 180 || diastolic >= 120) return "Very high reading — seek prompt medical advice";
  if (systolic >= 140 || diastolic >= 90) return "Stage 2 range";
  if (systolic >= 130 || diastolic >= 80) return "Stage 1 range";
  if (systolic >= 120) return "Elevated range";
  return "Normal range";
}
export const giCategory = (value: number) => (value <= 55 ? "Low" : value < 70 ? "Medium" : "High");
// Selected means ± SEM from Atkinson et al., Diabetes Care 2008, as reproduced by Harvard Health (2020).
export const giFoods = [
  { name: "Apple, raw", gi: 36, sem: 2, group: "Fruit" },
  { name: "Orange, raw", gi: 43, sem: 3, group: "Fruit" },
  { name: "Banana, raw", gi: 51, sem: 3, group: "Fruit" },
  { name: "Pineapple, raw", gi: 59, sem: 8, group: "Fruit" },
  { name: "Mango, raw", gi: 51, sem: 5, group: "Fruit" },
  { name: "Watermelon, raw", gi: 76, sem: 4, group: "Fruit" },
  { name: "Dates, raw", gi: 42, sem: 4, group: "Fruit" },
  { name: "White wheat bread", gi: 75, sem: 2, group: "Grains" },
  { name: "White rice, boiled", gi: 73, sem: 4, group: "Grains" },
  { name: "Brown rice, boiled", gi: 68, sem: 4, group: "Grains" },
  { name: "Barley", gi: 28, sem: 2, group: "Grains" },
  { name: "Rolled oat porridge", gi: 55, sem: 2, group: "Grains" },
  { name: "Chickpeas", gi: 28, sem: 9, group: "Legumes" },
  { name: "Kidney beans", gi: 24, sem: 4, group: "Legumes" },
  { name: "Lentils", gi: 32, sem: 5, group: "Legumes" },
] as const;
export const toolSources = {
  bmi: "https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html",
  a1c: "https://professional.diabetes.org/glucose_calc",
  pressure:
    "https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings",
  gi: "https://doi.org/10.2337/dc08-1239",
  giTable:
    "https://fertility.mthfrsupport.com.au/wp-content/uploads/2020/06/Glycemic-index-for-60-foods-Harvard-Health.pdf",
};
