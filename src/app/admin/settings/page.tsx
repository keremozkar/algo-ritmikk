import { auth } from '@/auth';
import { getSettings } from '@/lib/actions/settings';
import { redirect } from 'next/navigation';
import { SettingsForm } from '@/features/admin/settings/settings-form';
import { ProfileForm } from '@/features/admin/settings/profile-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getAdminUsers } from '@/lib/actions/users';
import { AdminUserList } from '@/features/admin/settings/user-list';
import { CreateUserDialog } from '@/features/admin/settings/create-user-dialog';

export default async function SettingsPage() {
    const session = await auth();
    if (!session?.user) {
        redirect('/api/auth/signin');
    }

    const sysSettings = await getSettings();
    const adminUsers = await getAdminUsers();

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-3xl font-bold tracking-tight text-slate-900">Ayarlar</h2>
                <p className="text-slate-500">Profil ve sistem ayarlarını buradan yönetin.</p>
            </div>

            <Tabs defaultValue="profile" className="space-y-4">
                <TabsList>
                    <TabsTrigger value="profile">Profilim</TabsTrigger>
                    <TabsTrigger value="branding">Kurumsal Kimlik</TabsTrigger>
                    <TabsTrigger value="users">Kullanıcı Yönetimi</TabsTrigger>
                </TabsList>

                <TabsContent value="profile" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Profil Bilgileri</CardTitle>
                            <CardDescription>
                                Yönetici hesabı bilgilerinizi güncelleyin.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ProfileForm user={session.user as any} />
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="branding" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Özelleştirme</CardTitle>
                            <CardDescription>
                                Platform görünümünü ayarlayın.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <SettingsForm settings={sysSettings} />
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="users" className="space-y-4">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0">
                            <div>
                                <CardTitle>Yönetici Kullanıcılar</CardTitle>
                                <CardDescription>
                                    Panele erişimi olan kullanıcıları yönetin.
                                </CardDescription>
                            </div>
                            <CreateUserDialog />
                        </CardHeader>
                        <CardContent>
                            <AdminUserList users={adminUsers} />
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}
