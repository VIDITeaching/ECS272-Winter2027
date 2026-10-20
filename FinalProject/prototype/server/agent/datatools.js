// Data tools the agent can call while planning, so every number in the
// narrative is computed rather than guessed. Pure functions over the rows.
import { mean, median, min, max, quantile, deviation, rollup } from "d3";

const CITY = { 0: "NY", 1: "SF" };

function stats(values) {
  const v = values.filter((x) => typeof x === "number" && !Number.isNaN(x));
  if (!v.length) return { count: 0 };
  return {
    count: v.length,
    mean: round(mean(v)),
    median: round(median(v)),
    min: min(v),
    max: max(v),
    p25: round(quantile(v, 0.25)),
    p75: round(quantile(v, 0.75)),
    sd: round(deviation(v) ?? 0),
  };
}

function round(x) {
  return x == null ? x : Math.round(x * 100) / 100;
}

function applyFilter(rows, filter) {
  if (!filter) return rows;
  const ops = {
    "==": (a, b) => a === b, "!=": (a, b) => a !== b,
    "<": (a, b) => a < b, "<=": (a, b) => a <= b,
    ">": (a, b) => a > b, ">=": (a, b) => a >= b,
  };
  return rows.filter((r) => filter.every((f) => ops[f.op](r[f.field], f.value)));
}

function pearson(rows, x, y) {
  const n = rows.length;
  if (n < 3) return null;
  const mx = mean(rows, (d) => d[x]), my = mean(rows, (d) => d[y]);
  let sxy = 0, sxx = 0, syy = 0;
  for (const d of rows) {
    const dx = d[x] - mx, dy = d[y] - my;
    sxy += dx * dy; sxx += dx * dx; syy += dy * dy;
  }
  return round(sxy / Math.sqrt(sxx * syy));
}

export function makeDataTools(pieces) {
  const fields = pieces.data.numeric_fields;
  const fieldEnum = { type: "string", enum: fields };
  const filterSchema = {
    type: "array",
    description: "Optional row filter, all conditions ANDed. Example: [{\"field\":\"year_built\",\"op\":\">=\",\"value\":2000}]",
    items: {
      type: "object",
      properties: {
        field: { type: "string", enum: [...fields, "in_sf"] },
        op: { type: "string", enum: ["==", "!=", "<", "<=", ">", ">="] },
        value: { type: "number" },
      },
      required: ["field", "op", "value"],
    },
  };

  const definitions = [
    {
      name: "describe_field",
      description: "Summary statistics (count, mean, median, min, max, quartiles, sd) of one numeric field, split by city (NY vs SF). Use this before writing any number into the narrative.",
      input_schema: {
        type: "object",
        properties: { field: fieldEnum, filter: filterSchema },
        required: ["field"],
      },
    },
    {
      name: "count_by",
      description: "Number of homes for each distinct value of a field (e.g. beds), split by city.",
      input_schema: {
        type: "object",
        properties: { field: fieldEnum, filter: filterSchema },
        required: ["field"],
      },
    },
    {
      name: "correlation",
      description: "Pearson correlation between two numeric fields, overall and per city.",
      input_schema: {
        type: "object",
        properties: { x: fieldEnum, y: fieldEnum, filter: filterSchema },
        required: ["x", "y"],
      },
    },
  ];

  const byCity = (rows, fn) => {
    const out = { all: fn(rows) };
    for (const [k, name] of Object.entries(CITY)) out[name] = fn(rows.filter((r) => r.in_sf === +k));
    return out;
  };

  const handlers = {
    describe_field({ field, filter }) {
      return byCity(applyFilter(pieces.rows, filter), (rows) => stats(rows.map((r) => r[field])));
    },
    count_by({ field, filter }) {
      return byCity(applyFilter(pieces.rows, filter), (rows) =>
        Object.fromEntries([...rollup(rows, (v) => v.length, (d) => d[field])].sort((a, b) => a[0] - b[0])));
    },
    correlation({ x, y, filter }) {
      return byCity(applyFilter(pieces.rows, filter), (rows) => pearson(rows, x, y));
    },
  };

  return { definitions, handlers };
}
