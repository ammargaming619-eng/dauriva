import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    app: "dauriva",
    stage: 1,
    region: "Kabupaten Bantul / DI Yogyakarta",
    nonCashPolicy: true,
    modules: ["/scan", "/studio", "/pameran", "/peta", "/dashboard"],
  });
}
