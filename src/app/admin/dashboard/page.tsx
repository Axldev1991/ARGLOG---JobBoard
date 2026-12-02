import Link from "next/link";
import { Building2, Users, Tags, Briefcase } from "lucide-react";
import { prisma } from "@/lib/db";
import { CompaniesView } from "@/components/admin/views/companies-view";
import { CandidatesView } from "@/components/admin/views/candidates-view";
import { TagsView } from "@/components/admin/views/tags-view";
import { JobsView } from "@/components/admin/views/jobs-view";
import {
    ADMIN_PAGE_SIZE,
    buildCandidateWhere,
    buildCompanyWhere,
    buildJobWhere,
    buildTagWhere,
    normalizeAdminView,
    normalizePage,
} from "@/domains/admin/dashboard-queries";

interface AdminDashboardProps {
    searchParams: Promise<{ view?: string; q?: string; page?: string }>;
}

/**
 * Main Admin Dashboard Controller.
 * Computes card totals via SQL count() and fetches only the active view with SQL pagination.
 */
export default async function AdminDashboard(props: AdminDashboardProps) {
    const searchParams = await props.searchParams;
    const view = normalizeAdminView(searchParams.view);
    const q = searchParams.q || "";
    const page = normalizePage(searchParams.page);
    const skip = (page - 1) * ADMIN_PAGE_SIZE;

    const companyWhere = buildCompanyWhere(q);
    const candidateWhere = buildCandidateWhere(q);
    const tagWhere = buildTagWhere(q);
    const jobWhere = buildJobWhere(q);

    const [companiesCount, candidatesCount, tagsCount, jobsCount] = await Promise.all([
        prisma.user.count({ where: companyWhere }),
        prisma.user.count({ where: candidateWhere }),
        prisma.tag.count({ where: tagWhere }),
        prisma.job.count({ where: jobWhere }),
    ]);

    const companySelect = {
        id: true,
        name: true,
        email: true,
        status: true,
        createdAt: true,
        companyProfile: true,
    } as const;

    const [companies, activeCompaniesTotal, candidates, tags, jobs] = await Promise.all([
        view === "companies"
            ? Promise.all([
                  prisma.user.findMany({
                      where: { ...companyWhere, status: "PENDING" },
                      select: companySelect,
                      orderBy: { createdAt: "desc" },
                  }),
                  prisma.user.findMany({
                      where: { ...companyWhere, status: { not: "PENDING" } },
                      select: companySelect,
                      orderBy: { createdAt: "desc" },
                      skip,
                      take: ADMIN_PAGE_SIZE,
                  }),
              ]).then(([pending, active]) => [...pending, ...active])
            : Promise.resolve([]),
        view === "companies"
            ? prisma.user.count({ where: { ...companyWhere, status: { not: "PENDING" } } })
            : Promise.resolve(0),
        view === "candidates"
            ? prisma.user.findMany({
                  where: candidateWhere,
                  orderBy: { createdAt: "desc" },
                  skip,
                  take: ADMIN_PAGE_SIZE,
                  select: {
                      id: true,
                      name: true,
                      email: true,
                      headline: true,
                      city: true,
                      resumeUrl: true,
                      _count: { select: { applications: true } },
                  },
              })
            : Promise.resolve([]),
        view === "tags"
            ? prisma.tag.findMany({
                  where: tagWhere,
                  orderBy: { name: "asc" },
                  skip,
                  take: ADMIN_PAGE_SIZE,
                  include: { _count: { select: { jobs: true } } },
              })
            : Promise.resolve([]),
        view === "jobs"
            ? prisma.job.findMany({
                  where: jobWhere,
                  orderBy: { createdAt: "desc" },
                  skip,
                  take: ADMIN_PAGE_SIZE,
                  include: {
                      author: {
                          select: {
                              id: true,
                              name: true,
                              email: true,
                              companyProfile: true,
                          },
                      },
                  },
              })
            : Promise.resolve([]),
    ]);

    const activeViewTotal =
        view === "companies"
            ? activeCompaniesTotal
            : view === "candidates"
              ? candidatesCount
              : view === "tags"
                ? tagsCount
                : jobsCount;
    const totalPages = Math.max(1, Math.ceil(activeViewTotal / ADMIN_PAGE_SIZE));


    return (
        <div className="w-full py-6 md:py-8">
            <h1 className="text-3xl font-bold mb-8 text-foreground">Panel de Control</h1>

            {/* SELECCIÓN DE VISTA (Tablero) */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                {/* CARD 1: Gestionar Empresas */}
                <Link
                    href="/admin/dashboard?view=companies"
                    className={`group p-6 rounded-xl border transition-all ${view === 'companies'
                        ? 'bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/20 shadow-md ring-1 ring-blue-200 dark:ring-blue-500/20'
                        : 'bg-card hover:shadow-lg hover:border-blue-200 dark:hover:border-blue-500/50'
                        }`}
                >
                    <div className="flex items-center justify-between mb-2">
                        <div className={`w-12 h-12 rounded-lg flex items-center justify-center transition-colors ${view === 'companies' ? 'bg-blue-600 text-white' : 'bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 group-hover:bg-blue-600 group-hover:text-white'
                            }`}>
                            <Building2 size={24} />
                        </div>
                        {view === 'companies' && <span className="bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded-full">Activo</span>}
                    </div>

                    <div className="flex justify-between items-end">
                        <div>
                            <h3 className={`text-lg font-bold ${view === 'companies' ? 'text-blue-700 dark:text-blue-400' : 'text-foreground'}`}>Empresas</h3>
                            <p className="text-muted-foreground text-sm mt-1">Control B2B y accesos.</p>
                        </div>
                        <span className="text-2xl font-bold text-foreground">{companiesCount}</span>
                    </div>
                </Link>

                {/* CARD 2: Gestionar Candidatos */}
                <Link
                    href="/admin/dashboard?view=candidates"
                    className={`group p-6 rounded-xl border transition-all ${view === 'candidates'
                        ? 'bg-purple-50 dark:bg-purple-500/10 border-purple-200 dark:border-purple-500/20 shadow-md ring-1 ring-purple-200 dark:ring-purple-500/20'
                        : 'bg-card hover:shadow-lg hover:border-purple-200 dark:hover:border-purple-500/50'
                        }`}
                >
                    <div className="flex items-center justify-between mb-2">
                        <div className={`w-12 h-12 rounded-lg flex items-center justify-center transition-colors ${view === 'candidates' ? 'bg-purple-600 text-white' : 'bg-purple-100 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400 group-hover:bg-purple-600 group-hover:text-purple-100'
                            }`}>
                            <Users size={24} />
                        </div>
                        {view === 'candidates' && <span className="bg-purple-600 text-white text-xs font-bold px-2 py-1 rounded-full">Activo</span>}
                    </div>

                    <div className="flex justify-between items-end">
                        <div>
                            <h3 className={`text-lg font-bold ${view === 'candidates' ? 'text-purple-700 dark:text-purple-400' : 'text-foreground'}`}>Candidatos</h3>
                            <p className="text-muted-foreground text-sm mt-1">Talento registrado.</p>
                        </div>
                        <span className="text-2xl font-bold text-foreground">{candidatesCount}</span>
                    </div>
                </Link>

                {/* CARD 3: Gestionar Tags */}
                <Link
                    href="/admin/dashboard?view=tags"
                    className={`group p-6 rounded-xl border transition-all ${view === 'tags'
                        ? 'bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/20 shadow-md ring-1 ring-green-200 dark:ring-green-500/20'
                        : 'bg-card hover:shadow-lg hover:border-green-200 dark:hover:border-green-500/50'
                        }`}
                >
                    <div className="flex items-center justify-between mb-2">
                        <div className={`w-12 h-12 rounded-lg flex items-center justify-center transition-colors ${view === 'tags' ? 'bg-green-600 text-white' : 'bg-green-100 dark:bg-green-500/20 text-green-600 dark:text-green-400 group-hover:bg-green-600 group-hover:text-white'
                            }`}>
                            <Tags size={24} />
                        </div>
                        {view === 'tags' && <span className="bg-green-600 text-white text-xs font-bold px-2 py-1 rounded-full">Activo</span>}
                    </div>

                    <div className="flex justify-between items-end">
                        <div>
                            <h3 className={`text-lg font-bold ${view === 'tags' ? 'text-green-700 dark:text-green-400' : 'text-foreground'}`}>Habilidades</h3>
                            <p className="text-muted-foreground text-sm mt-1">Diccionario de tags.</p>
                        </div>
                        <span className="text-2xl font-bold text-foreground">{tagsCount}</span>
                    </div>
                </Link>

                {/* CARD 4: Gestionar Ofertas (Moderación) */}
                <Link
                    href="/admin/dashboard?view=jobs"
                    className={`group p-6 rounded-xl border transition-all ${view === 'jobs'
                        ? 'bg-orange-50 dark:bg-orange-500/10 border-orange-200 dark:border-orange-500/20 shadow-md ring-1 ring-orange-200 dark:ring-orange-500/20'
                        : 'bg-card hover:shadow-lg hover:border-orange-200 dark:hover:border-orange-500/50'
                        }`}
                >
                    <div className="flex items-center justify-between mb-2">
                        <div className={`w-12 h-12 rounded-lg flex items-center justify-center transition-colors ${view === 'jobs' ? 'bg-orange-600 text-white' : 'bg-orange-100 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400 group-hover:bg-orange-600 group-hover:text-white'
                            }`}>
                            <Briefcase size={24} />
                        </div>
                        {view === 'jobs' && <span className="bg-orange-600 text-white text-xs font-bold px-2 py-1 rounded-full">Activo</span>}
                    </div>

                    <div className="flex justify-between items-end">
                        <div>
                            <h3 className={`text-lg font-bold ${view === 'jobs' ? 'text-orange-700 dark:text-orange-400' : 'text-foreground'}`}>Ofertas</h3>
                            <p className="text-muted-foreground text-sm mt-1">Moderación de contenido.</p>
                        </div>
                        <span className="text-2xl font-bold text-foreground">{jobsCount}</span>
                    </div>
                </Link>
            </div>

            {/* RENDERIZADO DE VISTAS */}
            {view === 'companies' && <CompaniesView companies={companies} />}
            {view === 'candidates' && <CandidatesView candidates={candidates} />}
            {view === 'tags' && <TagsView tags={tags} />}
            {view === 'jobs' && <JobsView jobs={jobs} />}

            {totalPages > 1 && (
                <div className="mt-6 flex items-center justify-between text-sm text-muted-foreground">
                    <span>
                        Página {page} de {totalPages}
                    </span>
                    <div className="flex gap-2">
                        {page > 1 && (
                            <Link
                                href={`/admin/dashboard?view=${view}${q ? `&q=${encodeURIComponent(q)}` : ""}&page=${page - 1}`}
                                className="px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-accent text-foreground"
                            >
                                Anterior
                            </Link>
                        )}
                        {page < totalPages && (
                            <Link
                                href={`/admin/dashboard?view=${view}${q ? `&q=${encodeURIComponent(q)}` : ""}&page=${page + 1}`}
                                className="px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-accent text-foreground"
                            >
                                Siguiente
                            </Link>
                        )}
                    </div>
                </div>
            )}

        </div>
    );
}