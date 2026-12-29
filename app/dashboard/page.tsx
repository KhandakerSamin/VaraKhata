import Link from "next/link";
import Logo from "@/components/Logo";

const nav = [
  "Overview",
  "Buildings",
  "Tenants",
  "Collections",
  "Due list",
  "Complaints",
  "Reports",
  "Settings",
];

const stats = [
  { label: "Collected this month", value: "৳2,55,000", note: "85 of 100 tenants" },
  { label: "Still due", value: "15", note: "৳41,500 outstanding" },
  { label: "Overdue", value: "3", note: "Past the 12 Jan deadline" },
  { label: "Vacant seats", value: "4", note: "Across 2 buildings" },
];

const rows = [
  { room: "Room 301", tenant: "Rakib Hasan", amount: "৳3,000", status: "Paid", pill: "bg-mist text-deep" },
  { room: "Room 302", tenant: "Sakib Rahman", amount: "৳1,500 due", status: "Part paid", pill: "bg-[#F7ECD2] text-[#7A5A12]" },
  { room: "Room 401", tenant: "Tanvir Ahmed", amount: "৳2,750", status: "Overdue", pill: "bg-[#FBE9E7] text-[#93302A]" },
  { room: "Room 402", tenant: "Hasan Mahmud", amount: "৳2,750", status: "Paid", pill: "bg-mist text-deep" },
  { room: "Room 501", tenant: "Ariful Islam", amount: "৳3,250", status: "Due", pill: "bg-[#F7ECD2] text-[#7A5A12]" },
  { room: "Room 502", tenant: "Naimul Karim", amount: "৳3,250", status: "Paid", pill: "bg-mist text-deep" },
];

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-stone text-ink lg:grid lg:grid-cols-[260px_1fr]">
      {/* Sidebar */}
      <aside className="hidden border-r border-line bg-deep px-6 py-7 text-stone lg:flex lg:flex-col">
        <Logo tone="light" markClassName="h-10 w-10" />
        <p className="mt-3 text-sm leading-relaxed text-stone/65">
          Broker workspace
          <br />
          Dattapara · 2 buildings
        </p>

        <nav className="mt-10 space-y-1 text-sm font-medium">
          {nav.map((item, index) => (
            <a
              key={item}
              href="#"
              className={`block rounded-xl px-4 py-2.5 transition ${
                index === 0
                  ? "bg-white/10 text-stone"
                  : "text-stone/65 hover:bg-white/5 hover:text-stone"
              }`}
            >
              {item}
            </a>
          ))}
        </nav>

        <div className="mt-auto rounded-2xl border border-white/10 bg-white/5 p-4 text-sm">
          <p className="font-semibold">Free pilot</p>
          <p className="mt-1 leading-relaxed text-stone/65">
            100 active seats · ৳500/month after pilot
          </p>
        </div>
      </aside>

      {/* Main column */}
      <section className="min-w-0">
        <header className="flex items-center justify-between border-b border-line bg-white px-5 py-4 sm:px-8">
          <div className="lg:hidden">
            <Logo markClassName="h-9 w-9" />
          </div>
          <div className="hidden lg:block">
            <p className="text-sm font-medium text-muted">Overview</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden items-center overflow-hidden rounded-full border border-line bg-stone text-xs font-semibold sm:inline-flex">
              <span className="bg-deep px-3 py-1.5 text-stone">English</span>
              <span className="px-3 py-1.5 font-bangla text-muted">বাংলা</span>
            </span>
            <Link
              href="/"
              className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-deep transition hover:border-brass"
            >
              View site
            </Link>
          </div>
        </header>

        <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-brass">
                January 2027
              </p>
              <h1 className="mt-3 font-display text-4xl font-semibold tracking-[-0.02em] text-deep">
                Collections
              </h1>
              <p className="mt-2 text-muted">
                Deadline 12 January · sample data, visual shell only
              </p>
            </div>
            <button
              type="button"
              className="rounded-full bg-deep px-6 py-3 text-sm font-semibold text-stone transition hover:bg-[#123a36]"
            >
              Remind due tenants
            </button>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => (
              <article
                key={stat.label}
                className="rounded-2xl border border-line bg-white p-5"
              >
                <p className="text-sm text-muted">{stat.label}</p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-deep">
                  {stat.value}
                </p>
                <p className="mt-1.5 text-sm text-muted">{stat.note}</p>
              </article>
            ))}
          </div>

          <div className="mt-6 overflow-hidden rounded-3xl border border-line bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-5">
              <div>
                <h2 className="font-display text-2xl font-semibold text-deep">
                  Due list
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Building A · all floors
                </p>
              </div>
              <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-deep">
                85% collected
              </span>
            </div>

            <div className="divide-y divide-line">
              {rows.map((row) => (
                <div
                  key={`${row.room}-${row.tenant}`}
                  className="grid grid-cols-[1fr_auto] items-center gap-3 px-6 py-4 text-sm sm:grid-cols-[140px_1fr_130px_110px]"
                >
                  <span className="font-semibold text-deep">{row.room}</span>
                  <span className="hidden text-muted sm:block">
                    {row.tenant}
                  </span>
                  <span className="hidden font-medium sm:block">
                    {row.amount}
                  </span>
                  <span
                    className={`justify-self-end rounded-full px-3 py-1 text-xs font-semibold ${row.pill}`}
                  >
                    {row.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <p className="mt-6 text-sm leading-relaxed text-muted">
            Next step: authentication, database models and the building setup
            flow. This page is intentionally static until that phase begins.
          </p>
        </div>
      </section>
    </main>
  );
}
