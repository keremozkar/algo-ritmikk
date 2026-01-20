import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    console.log('Seeding database with dummy data...')

    // 1. Create Extra Tenants
    const tenants = [
        { name: 'Acme Corp', code: 'ACME' },
        { name: 'Globex Corporation', code: 'GLOBEX' },
        { name: 'Soylent Corp', code: 'SOYLENT' },
        { name: 'Initech', code: 'INITECH' },
        { name: 'Umbrella Corp', code: 'UMBRELLA' }
    ]

    const createdTenants = []
    for (const t of tenants) {
        const tenant = await prisma.tenant.upsert({
            where: { code: t.code },
            update: {},
            create: {
                name: t.name,
                code: t.code,
                status: 'ACTIVE',
            },
        })
        createdTenants.push(tenant)
    }
    console.log('Tenants seeded.')

    // 2. Create Admin Users
    const passwordHash = await bcrypt.hash('123', 10)
    const admins = [
        {
            id: 'admin-user-1',
            email: 'admin@edu.com',
            fullName: 'Super Admin',
            role: 'SUPER_ADMIN',
            passwordHash,
        },
        {
            id: 'admin-user-test',
            email: 'test@test.com',
            fullName: 'Test User',
            role: 'SUPER_ADMIN',
            passwordHash,
        }
    ]

    for (const a of admins) {
        // @ts-ignore
        await prisma.user.upsert({
            where: { id: a.id },
            update: {
                email: a.email,
                fullName: a.fullName,
                passwordHash: a.passwordHash,
                role: a.role
            },
            create: a,
        })
    }
    console.log('Admin users seeded.')

    // 3. Create Assessments
    const assessmentsData = [
        { id: 'asm-1', title: 'Genel Yetenek Testi', type: 'TEST' },
        { id: 'asm-2', title: 'Kişilik Envanteri', type: 'INVENTORY' },
        { id: 'asm-3', title: 'İngilizce Seviye Tespit', type: 'TEST' },
        { id: 'asm-4', title: 'Yazılım Geliştirici Mülakatı', type: 'TEST' }
    ]

    const createdAssessments = []
    for (const data of assessmentsData) {
        const titleKey = `assessment.${data.id}.title`
        await prisma.translation.upsert({
            where: { key_lang: { key: titleKey, lang: 'tr' } },
            update: { value: data.title },
            create: { key: titleKey, lang: 'tr', value: data.title }
        })

        const assessment = await prisma.assessment.upsert({
            where: { id: data.id },
            update: {},
            create: {
                id: data.id,
                titleKey,
                type: data.type,
                defaultLang: 'tr',
                createdById: 'admin-user-test',
                questions: {
                    create: [
                        {
                            type: 'MULTIPLE_CHOICE',
                            order: 0,
                            textKey: `q-${data.id}-1`,
                            optionsConfig: JSON.stringify([{ label: 'Seçenek A' }, { label: 'Seçenek B' }, { label: 'Seçenek C' }]),
                            required: true
                        }
                    ]
                }
            }
        })

        await prisma.translation.upsert({
            where: { key_lang: { key: `q-${data.id}-1`, lang: 'tr' } },
            update: { value: `${data.title} Örnek Soru` },
            create: { key: `q-${data.id}-1`, lang: 'tr', value: `${data.title} Örnek Soru` }
        })

        createdAssessments.push(assessment)
    }
    console.log('Assessments seeded.')

    // 4. Create Assignments and Reports (Completed Sessions)
    console.log('Creating dummy reports...')
    const dummyUsers = [
        { name: 'Ahmet Yılmaz', email: 'ahmet@example.com' },
        { name: 'Ayşe Kaya', email: 'ayse@example.com' },
        { name: 'Mehmet Demir', email: 'mehmet@example.com' },
        { name: 'Elif Şahin', email: 'elif@example.com' },
        { name: 'Can Özkan', email: 'can@example.com' }
    ]

    for (let i = 0; i < 20; i++) {
        const tenant = createdTenants[i % createdTenants.length]
        const assessment = createdAssessments[i % createdAssessments.length]
        const userDate = dummyUsers[i % dummyUsers.length]

        const assignment = await prisma.assignment.create({
            data: {
                tenantId: tenant.id,
                assessmentId: assessment.id,
                accessCode: `CODE-${i}-${Math.floor(Math.random() * 1000)}`,
                // @ts-ignore
                validFrom: new Date(),
            }
        })

        const user = await prisma.user.create({
            data: {
                fullName: userDate.name,
                email: `${i}-${userDate.email}`,
                tenantId: tenant.id,
                role: 'PARTICIPANT'
            }
        })

        const session = await prisma.session.create({
            data: {
                assignmentId: assignment.id,
                userId: user.id,
                status: 'COMPLETED',
                finishedAt: new Date(Date.now() - Math.random() * 1000 * 60 * 60 * 24 * 7), // within last 7 days
            }
        })

        // Add an answer
        const question = await prisma.question.findFirst({ where: { assessmentId: assessment.id } })
        if (question) {
            await prisma.answer.create({
                data: {
                    sessionId: session.id,
                    questionId: question.id,
                    value: 'Süper bir cevap',
                    responseTime: 10
                }
            })
        }
    }

    console.log('Dummy reports seeded.')
}

main()
    .then(async () => {
        await prisma.$disconnect()
    })
    .catch(async (e) => {
        console.error(e)
        await prisma.$disconnect()
        process.exit(1)
    })
