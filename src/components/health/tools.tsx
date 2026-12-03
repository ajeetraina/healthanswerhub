import { Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import {
  Apple,
  ArrowLeftRight,
  ArrowRight,
  Calculator,
  Droplets,
  Heart,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  averageGlucose,
  bloodPressureCategory,
  bmi,
  bmiCategory,
  giCategory,
  giFoods,
  glucoseConvert,
  toolDefinitions,
  toolSources,
  type ToolSlug,
} from "@/lib/health-tools";
const icons = {
  scale: Scale,
  droplet: Droplets,
  arrows: ArrowLeftRight,
  heart: Heart,
  apple: Apple,
};
export function ToolCards() {
  return (
    <div className="tool-grid">
      {toolDefinitions.map((tool) => {
        const Icon = icons[tool.icon];
        return (
          <Link
            className="tool-card"
            key={tool.slug}
            to="/tools/$tool"
            params={{ tool: tool.slug }}
          >
            <span className="tool-icon">
              <Icon size={24} />
            </span>
            <h3>{tool.title}</h3>
            <p>{tool.description}</p>
            <span className="text-link">
              Open tool <ArrowRight size={16} />
            </span>
          </Link>
        );
      })}
    </div>
  );
}
export function ToolsLibrary() {
  return (
    <main className="site-width page-main">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>Health tools</span>
      </nav>
      <span className="eyebrow">UNDERSTAND YOUR NUMBERS</span>
      <h1>Health tools</h1>
      <p className="page-lead">
        Simple calculations and evidence-based reference guides. Educational information, not a
        diagnosis.
      </p>
      <ToolCards />
      <div className="notice">
        Your entries stay on this page. They are not saved or sent to a service.
      </div>
    </main>
  );
}
export function ToolPage({ slug }: { slug: ToolSlug }) {
  const tool = toolDefinitions.find((t) => t.slug === slug);
  const [unit, setUnit] = useState("metric");
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const [result, setResult] = useState<{ value: string; detail: string } | null>(null);
  const [error, setError] = useState("");
  const [food, setFood] = useState("");
  const [group, setGroup] = useState("All");
  const [band, setBand] = useState("All");
  if (!tool) return null;
  const isBmi = slug === "bmi-calculator";
  const isA1c = slug === "hba1c-to-average-glucose";
  const isGlucose = slug === "blood-glucose-converter";
  const isPressure = slug === "blood-pressure-guide";
  const isGi = slug === "glycemic-index-explorer";
  const source = isBmi
    ? toolSources.bmi
    : isA1c || isGlucose
      ? toolSources.a1c
      : isPressure
        ? toolSources.pressure
        : toolSources.gi;
  function calculate(e: FormEvent) {
    e.preventDefault();
    setError("");
    setResult(null);
    const a = Number(first);
    const b = Number(second);
    if (isBmi) {
      const value = bmi(
        unit === "imperial" ? a * 0.45359237 : a,
        unit === "imperial" ? b * 2.54 : b,
      );
      if (value !== null) {
        setResult({
          value: `${value.toFixed(1)} kg/m²`,
          detail: `Adult BMI reference category: ${bmiCategory(value)}. This is a screening measure, not a diagnosis.`,
        });
        return;
      }
    }
    if (isA1c) {
      const value = averageGlucose(a);
      if (value !== null) {
        setResult({
          value: `${Math.round(value)} mg/dL`,
          detail: `${(value / 18).toFixed(1)} mmol/L estimated average glucose. This is an estimate, not a current glucose reading.`,
        });
        return;
      }
    }
    if (isGlucose) {
      const from = unit === "mmol/L" ? "mmol/L" : "mg/dL";
      const value = glucoseConvert(a, from);
      if (value !== null) {
        setResult({
          value: `${value.toFixed(from === "mg/dL" ? 1 : 0)} ${from === "mg/dL" ? "mmol/L" : "mg/dL"}`,
          detail:
            "Unit conversion only. The result does not determine whether a reading is healthy for you.",
        });
        return;
      }
    }
    if (isPressure) {
      const value = bloodPressureCategory(a, b);
      if (value !== null) {
        setResult({
          value: `${a}/${b} mmHg`,
          detail: `${value}. A single reading does not establish a diagnosis; local guidelines and individual circumstances differ.`,
        });
        return;
      }
    }
    setError(
      isA1c
        ? "Enter an HbA1c percentage from 4 to 15. Other values need clinician interpretation."
        : isPressure
          ? "Enter positive readings with systolic higher than diastolic."
          : "Enter positive, finite measurements in the selected units.",
    );
  }
  const filtered = giFoods.filter(
    (f) =>
      f.name.toLowerCase().includes(food.toLowerCase()) &&
      (group === "All" || f.group === group) &&
      (band === "All" || giCategory(f.gi) === band),
  );
  return (
    <main className="site-width page-main">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/tools">Health tools</Link>
        <span>/</span>
        <span>{tool.title}</span>
      </nav>
      <span className="eyebrow">HEALTHANSWERHUB · HEALTH TOOLS</span>
      <h1>{tool.title}</h1>
      <p className="page-lead">{tool.description}</p>
      {isPressure && (
        <div className="emergency-notice">
          <Heart size={22} />
          <div>
            <strong>Symptoms can require emergency care, regardless of the number.</strong>
            <p>
              For chest pain, difficulty breathing, sudden weakness, vision changes or difficulty
              speaking, contact your local emergency service. If a reading is around 180/120 mmHg or
              above with these symptoms, do not wait for this guide. Without symptoms, a very high
              reading still needs prompt professional advice.
            </p>
          </div>
        </div>
      )}
      {isBmi && (
        <p className="tool-limit">
          For adults aged 20 and over. Not suitable for children or pregnancy; BMI does not directly
          measure body fat or account for muscle mass.
        </p>
      )}
      {!isGi ? (
        <form
          className="calculator-panel"
          onSubmit={calculate}
          onChange={() => {
            setResult(null);
            setError("");
          }}
        >
          {isBmi && (
            <fieldset className="unit-options">
              <legend>Measurement units</legend>
              <label>
                <input
                  type="radio"
                  checked={unit === "metric"}
                  onChange={() => {
                    setUnit("metric");
                    setFirst("");
                    setSecond("");
                  }}
                />{" "}
                Metric
              </label>
              <label>
                <input
                  type="radio"
                  checked={unit === "imperial"}
                  onChange={() => {
                    setUnit("imperial");
                    setFirst("");
                    setSecond("");
                  }}
                />{" "}
                Imperial
              </label>
            </fieldset>
          )}
          {isGlucose && (
            <label className="field">
              Convert from
              <select
                value={unit === "mmol/L" ? "mmol/L" : "mg/dL"}
                onChange={(e) => setUnit(e.target.value)}
              >
                <option>mg/dL</option>
                <option>mmol/L</option>
              </select>
            </label>
          )}
          <div className="calculator-fields">
            <label className="field">
              {isBmi
                ? `Weight (${unit === "imperial" ? "lb" : "kg"})`
                : isA1c
                  ? "HbA1c (%)"
                  : isPressure
                    ? "Systolic (mmHg)"
                    : `Blood glucose (${unit === "mmol/L" ? "mmol/L" : "mg/dL"})`}
              <input
                type="number"
                step="any"
                required
                value={first}
                onChange={(e) => setFirst(e.target.value)}
                inputMode="decimal"
              />
            </label>
            {(isBmi || isPressure) && (
              <label className="field">
                {isBmi ? `Height (${unit === "imperial" ? "inches" : "cm"})` : "Diastolic (mmHg)"}
                <input
                  type="number"
                  step="any"
                  required
                  value={second}
                  onChange={(e) => setSecond(e.target.value)}
                  inputMode="decimal"
                />
              </label>
            )}
          </div>
          <Button type="submit">
            <Calculator size={18} />
            {isPressure ? "Compare reading" : "Calculate"}
          </Button>
          {error && (
            <p role="alert" className="calculator-error">
              {error}
            </p>
          )}
          {result && (
            <output className="calculator-result" aria-live="polite">
              <strong>{result.value}</strong>
              <p>{result.detail}</p>
            </output>
          )}
        </form>
      ) : (
        <>
          <div className="gi-filters">
            <label className="field">
              Find a food
              <input value={food} onChange={(e) => setFood(e.target.value)} type="search" />
            </label>
            <label className="field">
              Food group
              <select value={group} onChange={(e) => setGroup(e.target.value)}>
                {["All", "Fruit", "Grains", "Legumes"].map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </label>
            <label className="field">
              GI range
              <select value={band} onChange={(e) => setBand(e.target.value)}>
                {["All", "Low", "Medium", "High"].map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="table-scroll">
            <table>
              <caption>
                Selected GI estimates (glucose = 100), means ± standard error of the mean
              </caption>
              <thead>
                <tr>
                  <th scope="col">Food</th>
                  <th scope="col">Group</th>
                  <th scope="col">GI</th>
                  <th scope="col">Range</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((f) => (
                  <tr key={f.name}>
                    <th scope="row">{f.name}</th>
                    <td>{f.group}</td>
                    <td>
                      {f.gi} ± {f.sem}
                    </td>
                    <td>
                      <span className={`gi-tag gi-tag-${giCategory(f.gi).toLowerCase()}`}>
                        {giCategory(f.gi)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <p role="status">No matching foods. Try another name or clear the filters.</p>
            )}
          </div>
        </>
      )}
      <section className="tool-method">
        <h2>Methodology and limitations</h2>
        {isBmi && (
          <>
            <p>
              BMI = weight in kilograms ÷ height in metres squared. Imperial inputs are converted
              using 1 lb = 0.45359237 kg and 1 inch = 2.54 cm. Adult reference categories: below
              18.5 underweight; 18.5 to below 25 healthy weight; 25 to below 30 overweight; 30 and
              above obesity.
            </p>
            <p>
              Interpretation varies with ethnicity, body composition and clinical context. Discuss
              concerns with a healthcare professional.
            </p>
          </>
        )}
        {isA1c && (
          <>
            <p>
              The ADAG equation is eAG (mg/dL) = 28.7 × HbA1c (%) − 46.7; divide by 18 for mmol/L.
              For example, 7% gives about 154 mg/dL (8.6 mmol/L). This tool accepts 4–15% for an
              educational estimate; it does not set a treatment target.
            </p>
            <p>
              Anaemia, haemoglobin variants, pregnancy, transfusions and conditions affecting red
              blood cell lifespan can make HbA1c misleading. Averages hide highs and lows. Do not
              use this estimate for medication or insulin dosing.
            </p>
          </>
        )}
        {isGlucose && (
          <>
            <p>
              For glucose, mg/dL ÷ 18 ≈ mmol/L; mmol/L × 18 ≈ mg/dL. For example, 180 mg/dL equals
              approximately 10.0 mmol/L. This rounded factor applies to glucose, not cholesterol,
              HbA1c mmol/mol or other laboratory measurements.
            </p>
            <p>
              Displayed values are rounded. This tool does not recommend medication changes or
              identify an emergency.
            </p>
          </>
        )}
        {isPressure && (
          <>
            <p>
              The reference ranges below are from the American Heart Association for adults. The
              higher category of either number applies. This guide conservatively flags readings at
              180 systolic or 120 diastolic as very high; the AHA table describes values above those
              thresholds. Low readings also require clinical context and cannot be assessed by this
              guide.
            </p>
            <div className="table-scroll">
              <table>
                <caption>Adult blood pressure reference ranges (US AHA)</caption>
                <thead>
                  <tr>
                    <th>Range</th>
                    <th>Systolic</th>
                    <th>Diastolic</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Normal</td>
                    <td>Below 120</td>
                    <td>and below 80</td>
                  </tr>
                  <tr>
                    <td>Elevated</td>
                    <td>120–129</td>
                    <td>and below 80</td>
                  </tr>
                  <tr>
                    <td>Stage 1</td>
                    <td>130–139</td>
                    <td>or 80–89</td>
                  </tr>
                  <tr>
                    <td>Stage 2</td>
                    <td>140 or more</td>
                    <td>or 90 or more</td>
                  </tr>
                  <tr>
                    <td>Very high</td>
                    <td>180 or more</td>
                    <td>or 120 or more</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              Measure while seated and rested, with back and arm supported and an appropriate cuff.
              Repeated measurements and professional assessment are needed. These categories are not
              for pregnancy or children and may differ from your country’s guidelines.
            </p>
          </>
        )}
        {isGi && (
          <>
            <p>
              GI compares the blood glucose response to a fixed amount of available carbohydrate
              with a glucose reference (100). Low GI is 55 or less, medium is 56–69, and high is 70
              or more. Values here are selected estimates from the 2008 international tables,
              reproduced by Harvard Health in 2020; they are not measurements of every variety or
              brand.
            </p>
            <p>
              Ripeness, processing, preparation and individual response can change results. GI does
              not account for portion size, total carbohydrate, nutritional quality or mixed meals;
              glycemic load also accounts for carbohydrate in a serving. No food here is
              automatically “safe” or “forbidden”. This is not a personalised diabetes meal plan.
            </p>
          </>
        )}
      </section>
      <section className="tool-method">
        <h2>References</h2>
        <ul>
          <li>
            <a href={source} target="_blank" rel="noopener noreferrer">
              {isBmi
                ? "CDC — Adult BMI categories"
                : isA1c || isGlucose
                  ? "American Diabetes Association — eAG/A1C conversion"
                  : isPressure
                    ? "American Heart Association — Understanding blood pressure readings"
                    : "Atkinson et al. — International tables of glycemic index and glycemic load values (2008)"}
            </a>
          </li>
          {isGi && (
            <li>
              <a href={toolSources.giTable} target="_blank" rel="noopener noreferrer">
                Harvard Health — Glycemic index for 60+ foods (2020 archived table)
              </a>
            </li>
          )}
        </ul>
      </section>
      <div className="notice">
        <ShieldCheck size={20} /> Educational information only. This tool does not diagnose disease
        or replace advice from a qualified healthcare professional.
      </div>
      <Link className="text-link" to="/tools">
        All health tools <ArrowRight size={16} />
      </Link>
    </main>
  );
}
