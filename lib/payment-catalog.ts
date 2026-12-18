// Server-authoritative KRW catalog. Use the previously requested base rates for web checkout.
export const CASH_PACKS = [
  {id:"c100",amount:100,canato:10},
  {id:"c500",amount:500,canato:50},
  {id:"c1000",amount:1000,canato:110},
  {id:"c5000",amount:5000,canato:600},
  {id:"c10000",amount:10000,canato:1200},
  {id:"c50000",amount:50000,canato:7000},
  {id:"c100000",amount:100000,canato:50000}
] as const;
