import { NextResponse, type NextRequest } from "next/server";
import { ListingKindFilterSchema, queryDemoCategories } from "@ustorent/shared";

export async function GET(request: NextRequest) {
  const rawKind = request.nextUrl.searchParams.get("kind") ?? "all";
  const parsedKind = ListingKindFilterSchema.safeParse(rawKind);

  if (!parsedKind.success) {
    return NextResponse.json(
      {
        type: "https://api.ustorent.kg/problems/invalid-query",
        title: "Некорректный фильтр типа витрины",
        status: 400,
        detail: "Параметр kind должен принимать значение all, equipment или service.",
        instance: request.nextUrl.pathname,
      },
      {
        status: 400,
        headers: { "Content-Type": "application/problem+json" },
      }
    );
  }

  const data = queryDemoCategories(parsedKind.data);
  return NextResponse.json(data, { status: 200 });
}
