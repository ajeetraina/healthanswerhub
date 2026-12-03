import { describe, expect, it } from "vitest";
import {
  averageGlucose,
  bloodPressureCategory,
  bmi,
  bmiCategory,
  giCategory,
  giFoods,
  glucoseConvert,
  toolDefinitions,
} from "@/lib/health-tools";
describe("Independent educational tools", () => {
  it("provides all five requested tools", () => {
    expect(toolDefinitions.map((t) => t.slug)).toEqual([
      "bmi-calculator",
      "hba1c-to-average-glucose",
      "blood-glucose-converter",
      "blood-pressure-guide",
      "glycemic-index-explorer",
    ]);
  });
  it("uses kg divided by metres squared for BMI", () => {
    expect(bmi(70, 175)).toBeCloseTo(22.857142857);
    expect(bmi(154.3235835 * 0.45359237, 68.8976378 * 2.54)).toBeCloseTo(22.857142857);
  });
  it.each([
    [18.49, "Underweight"],
    [18.5, "Healthy weight"],
    [24.99, "Healthy weight"],
    [25, "Overweight"],
    [29.99, "Overweight"],
    [30, "Obesity"],
  ])("uses CDC adult BMI boundary %s", (value, category) => {
    expect(bmiCategory(Number(value))).toBe(category);
  });
  it("uses the ADA ADAG equation", () => {
    expect(averageGlucose(7)).toBeCloseTo(154.2);
    expect(averageGlucose(6)).toBeCloseTo(125.5);
  });
  it("limits the educational eAG input to the documented 4–15 percent range", () => {
    expect(averageGlucose(3.99)).toBeNull();
    expect(averageGlucose(15.01)).toBeNull();
    expect(averageGlucose(4)).toBeCloseTo(68.1);
    expect(averageGlucose(15)).toBeCloseTo(383.8);
  });
  it("converts glucose in both directions", () => {
    expect(glucoseConvert(180, "mg/dL")).toBe(10);
    expect(glucoseConvert(10, "mmol/L")).toBe(180);
  });
  it.each([
    [119, 79, "Normal range"],
    [120, 79, "Elevated range"],
    [130, 70, "Stage 1 range"],
    [110, 80, "Stage 1 range"],
    [140, 70, "Stage 2 range"],
    [110, 90, "Stage 2 range"],
    [180, 80, "Very high reading — seek prompt medical advice"],
    [160, 120, "Very high reading — seek prompt medical advice"],
  ])("uses the higher BP category and conservative emergency boundary %s/%s", (s, d, category) => {
    expect(bloodPressureCategory(Number(s), Number(d))).toBe(category);
  });
  it("rejects invalid, missing, nonfinite and overflow measurements", () => {
    expect(bmi(70, 0)).toBeNull();
    expect(bmi(-1, 170)).toBeNull();
    expect(bmi(Infinity, 170)).toBeNull();
    expect(bmi(70, Number.MIN_VALUE)).toBeNull();
    expect(averageGlucose(NaN)).toBeNull();
    expect(glucoseConvert(-1, "mg/dL")).toBeNull();
    expect(glucoseConvert(1e308, "mmol/L")).toBeNull();
    expect(bloodPressureCategory(80, 120)).toBeNull();
  });
  it.each([
    [55, "Low"],
    [56, "Medium"],
    [69, "Medium"],
    [70, "High"],
  ])("uses GI boundary %s", (value, category) => {
    expect(giCategory(Number(value))).toBe(category);
  });
  it("uses documented estimates rather than the previous unsourced fruit values", () => {
    expect(giFoods.find((f) => f.name === "Dates, raw")?.gi).toBe(42);
    expect(giFoods.find((f) => f.name === "Banana, raw")?.gi).toBe(51);
    expect(giFoods.find((f) => f.name === "Watermelon, raw")?.gi).toBe(76);
  });
});
