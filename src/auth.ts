import NextAuth, { type DefaultSession, type User as NextAuthUser } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { authConfig } from './auth.config';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';

// Extend the built-in session types
declare module 'next-auth' {
    interface Session {
        user: {
            id: string;
            role: string;
            tenantId?: string;
        } & DefaultSession['user'];
    }

    interface User {
        role: string;
        tenantId?: string;
    }
}

declare module '@auth/core/jwt' {
    interface JWT {
        id: string;
        role: string;
        tenantId?: string;
    }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
    ...authConfig,
    secret: process.env.AUTH_SECRET,
    trustHost: true,
    debug: process.env.NODE_ENV === 'development',
    providers: [
        Credentials({
            async authorize(credentials) {
                const parsedCredentials = z
                    .object({
                        email: z.string().email().optional(),
                        password: z.string().optional(),
                        accessCode: z.string().optional(),
                        tenantCode: z.string().optional(),
                        userId: z.string().optional() // For participant flow
                    })
                    .safeParse(credentials);

                if (!parsedCredentials.success) return null;

                const { email, password, accessCode, tenantCode, userId } = parsedCredentials.data;
                console.log('--- Login Attempt ---', { email, accessCode, tenantCode });

                try {
                    // Admin Flow - Email + Password
                    if (email && password) {
                        const user = await prisma.user.findFirst({ where: { email } });
                        if (!user || !user.passwordHash) {
                            console.log('User not found or no hash');
                            return null;
                        }

                        const match = await bcrypt.compare(password, user.passwordHash);
                        if (match) {
                            console.log('Login successful for:', email);
                            return {
                                id: user.id,
                                email: user.email,
                                name: user.fullName,
                                role: user.role,
                                tenantId: user.tenantId || undefined
                            };
                        }
                        console.log('Password mismatch');
                        return null;
                    }

                    // #4: Fixed Participant Flow - Now returns actual user data
                    if (userId && tenantCode) {
                        // Validate tenant exists
                        const tenant = await prisma.tenant.findUnique({
                            where: { code: tenantCode.toUpperCase() }
                        });
                        if (!tenant) {
                            console.log('Tenant not found:', tenantCode);
                            return null;
                        }

                        // Get the actual user
                        const user = await prisma.user.findUnique({
                            where: { id: userId }
                        });

                        if (!user) {
                            console.log('User not found:', userId);
                            return null;
                        }

                        console.log('Participant login successful for:', user.fullName);
                        return {
                            id: user.id,
                            email: user.email,
                            name: user.fullName,
                            role: user.role,
                            tenantId: tenant.id
                        };
                    }

                    // Access code only flow (for portal entry)
                    if (accessCode && tenantCode) {
                        const tenant = await prisma.tenant.findUnique({
                            where: { code: tenantCode.toUpperCase() }
                        });
                        if (!tenant) return null;

                        // Validate access code exists
                        const assignment = await prisma.assignment.findUnique({
                            where: { accessCode }
                        });
                        if (!assignment) return null;

                        // Return a temporary participant session
                        return {
                            id: `temp-${Date.now()}`,
                            name: 'Katılımcı',
                            role: 'PARTICIPANT',
                            tenantId: tenant.id
                        };
                    }
                } catch (error) {
                    console.error('Authorize error details:', error);
                    return null;
                }
                return null;
            },
        }),
    ],
    callbacks: {
        async jwt({ token, user }) {
            if (user) {
                token.id = user.id as string;
                token.role = user.role;
                token.tenantId = user.tenantId;
            }
            return token;
        },
        async session({ session, token }) {
            if (token && session.user) {
                session.user.id = token.id;
                session.user.role = token.role;
                session.user.tenantId = token.tenantId;
            }
            return session;
        }
    }
});
