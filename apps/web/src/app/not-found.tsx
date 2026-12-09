import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
        404 · Страница не найдена
      </span>
      <h1 className="mt-4 text-2xl font-black text-slate-900">
        Объявление снято с публикации или адрес указан неверно
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Вернитесь на главную витрину — там десятки свободных единиц техники и проверенных мастеров.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-amber-600 px-5 text-sm font-semibold text-white shadow-sm hover:bg-amber-700"
      >
        Перейти в каталог
      </Link>
    </div>
  );
}
