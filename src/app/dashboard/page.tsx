import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { CandidateView } from "@/components/shared/dashboard/candidate/view";
import { CompanyView } from "@/components/shared/dashboard/company/view";


export default async function DashboardPage(props: { searchParams: Promise<{ tab?: string }> }) {
    const searchParams = await props.searchParams;
    const activeTab = searchParams.tab;

    const session = await getSession();
    if (!session) {
        redirect("/login");
    }

    const effectiveRole = session.role;

    // Si eres Admin o Dev, te mandamos a tu panel especial antes de consultar tablas innecesarias
    if (effectiveRole === 'admin' || effectiveRole === 'dev') {
        redirect("/admin/dashboard");
    }

    // Obtenemos el usuario FRESCO de la base de datos, incluyendo sus tags (sin password)
    const [user, allTags] = await Promise.all([
        prisma.user.findUnique({
            where: { id: session.id },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                status: true,
                headline: true,
                city: true,
                bio: true,
                linkedin: true,
                phone: true,
                resumeUrl: true,
                avatarUrl: true,
                companyProfile: true,
                tags: true,
            }
        }),
        prisma.tag.findMany({
            orderBy: { name: 'asc' }
        })
    ]);

    if (!user) {
        redirect("/login");
    }

    if (effectiveRole === 'candidate') {
        const applications = await prisma.application.findMany({
            where: { userId: user.id },
            include: { job: true },
            orderBy: { createdAt: 'desc' }
        });

        return (
            <CandidateView
                user={user}
                allTags={allTags}
                applications={applications}
                activeTab={activeTab as "profile" | "applications"}
            />
        );
    }

    // Si es empresa, buscamos sus trabajos
    const myJobs = await prisma.job.findMany({
        where: {
            authorId: user.id
        },
        include: {
            applications: true
        },
        orderBy: {
            createdAt: 'desc'
        }
    })

    return (
        <CompanyView
            jobs={myJobs}
            profile={user.companyProfile}
            allTags={allTags}
            activeTab={activeTab as "jobs" | "candidates" | "profile"}
        />
    );
}
