import { NextResponse, type NextRequest } from "next/server";
import { getDemoListingDetailBySlug, ProblemDetailsError } from "@ustorent/shared";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  try {
    const detail = getDemoListingDetailBySlug(slug);
    return NextResponse.json(detail, { status: 200 });
  } catch (err) {
    if (err instanceof ProblemDetailsError) {
      return NextResponse.json(err.problem, {
        status: err.status,
        headers: { "Content-Type": "application/problem+json" },
      });
    }
    return NextResponse.json(
      {
        type: "https://api.ustorent.kg/problems/internal-error",
        title: "Внутренняя ошибка сервера",
        status: 500,
        detail: "Не удалось загрузить карточку объявления.",
        instance: request.nextUrl.pathname,
      },
      {
        status: 500,
        headers: { "Content-Type": "application/problem+json" },
      }
    );
  }
}
