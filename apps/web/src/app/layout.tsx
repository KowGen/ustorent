import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { HardHat, MapPin, ShieldCheck } from "lucide-react";
import { AppProviders } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "UstoRent — Аренда спецтехники, инструмента и услуги мастеров в Кыргызстане",
    template: "%s | UstoRent Кыргызстан",
  },
  description:
    "Единый маркетплейс аренды спецтехники (экскаваторы, тракторы), строительного инструмента и услуг проверенных мастеров (сварщики, электрики) в Бишкеке, Оше и по всему Кыргызстану с Безопасной сделкой.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <AppProviders>
          <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
              <Link
                href="/"
                className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 rounded-xl"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-slate-950 shadow-sm">
                  <HardHat className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <span className="text-lg font-black tracking-tight text-slate-900">
                    Usto<span className="text-amber-600">Rent</span>
                  </span>
                  <span className="block text-[11px] font-medium text-slate-500">
                    Техника и мастера · Кыргызстан
                  </span>
                </div>
              </Link>

              <nav aria-label="Навигация" className="flex items-center gap-3 sm:gap-5">
                <div className="hidden items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 md:inline-flex">
                  <MapPin className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                  Кыргызстан · Сом (KGS)
                </div>

                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Безопасная сделка</span>
                </div>
              </nav>
            </div>
          </header>

          <main className="flex-1">{children}</main>

          <footer className="mt-16 border-t border-slate-200 bg-white">
            <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
              <p>
                © {new Date().getFullYear()} UstoRent Кыргызстан. Расчёты в сомах (KGS) через
                эскроу «Безопасная сделка».
              </p>
              <p>Бишкек · Ош · Джалал-Абад · Каракол · Токмок</p>
            </div>
          </footer>
        </AppProviders>
      </body>
    </html>
  );
}
