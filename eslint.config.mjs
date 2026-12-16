// ESLint: Next.js + typescript-eslint, plus the local-time ban (patterns/date-time.md).
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const LOCAL = "getDate|getDay|getMonth|getFullYear|getYear|getHours|getMinutes|getSeconds|getMilliseconds|setDate|setMonth|setFullYear|setHours|setMinutes|setSeconds|setMilliseconds";
const timeBan = [
  { selector: `MemberExpression[property.name=/^(${LOCAL})$/]`, message: "Local-time methods are banned: use the getUTC* methods or the time helpers (patterns/date-time.md)." },
  { selector: "NewExpression[callee.name='Date'][arguments.length>1]", message: "new Date(y, m, d) is local time: use Date.UTC (patterns/date-time.md)." },
  { selector: "NewExpression[callee.name='Date'] > Literal[value=/^\\d{4}-\\d{2}-\\d{2}$/]", message: "Don't parse a date-only string with new Date: use the time helpers (patterns/date-time.md)." },
  { selector: "CallExpression[callee.property.name='toLocaleDateString']:not(:has(Property[key.name='timeZone']))", message: "toLocaleDateString needs an explicit timeZone (patterns/date-time.md)." },
];

const config = [
  ...nextVitals,
  ...nextTs,
  {
    ignores: ["node_modules/**", ".next/**", "convex/_generated/**", "coverage/**", "playwright-report/**", "test-results/**", "next-env.d.ts", ".npm-cache/**", "knowledge-base/**", ".sdlc/**"],
  },
  { rules: { "no-restricted-syntax": ["error", ...timeBan] } },
  { files: ["tests/**"], rules: { "@typescript-eslint/no-non-null-assertion": "off" } },
];

export default config;
