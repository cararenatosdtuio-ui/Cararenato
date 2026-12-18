// Retired endpoint for clients that still have the checkout page cached.
function retired() {
  return Response.json(
    { error: "현금 결제가 종료되었습니다. 새로고침 후 내 지갑에서 Canto를 교환하세요." },
    { status: 410, headers: { "Cache-Control": "no-store" } },
  );
}
export function GET() { return retired(); }
export function POST() { return retired(); }
