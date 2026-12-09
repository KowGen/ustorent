import { NextResponse, type NextRequest } from "next/server";
import { CatalogSearchQuerySchema, queryDemoListings } from "@ustorent/shared";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;

  const rawQuery = {
    kind: sp.get("kind") ?? undefined,
    categorySlug: sp.get("categorySlug") ?? undefined,
    city: sp.get("city") ?? undefined,
    q: sp.get("q") ?? undefined,
    onlySafeDeal: sp.get("onlySafeDeal") === "true" ? true : undefined,
    noDeposit: sp.get("noDeposit") === "true" ? true : undefined,
    withOperator: sp.get("withOperator") === "true" ? true : undefined,
    attrs: sp.get("attrs") ?? undefined,
    sort: sp.get("sort") ?? undefined,
    page: sp.get("page") ?? undefined,
    pageSize: sp.get("pageSize") ?? undefined,
  };

  const parsed = CatalogSearchQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    const errors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".") || "query";
      errors[key] = [...(errors[key] ?? []), issue.message];
    }

    return NextResponse.json(
      {
        type: "https://api.ustorent.kg/problems/validation-error",
        title: "Ошибка параметров фильтрации каталога",
        status: 422,
        detail: "Проверьте корректность параметров поиска.",
        instance: request.nextUrl.pathname,
        errors,
      },
      {
        status: 422,
        headers: { "Content-Type": "application/problem+json" },
      }
    );
  }

  const result = queryDemoListings(parsed.data);
  return NextResponse.json(result, { status: 200 });
}
