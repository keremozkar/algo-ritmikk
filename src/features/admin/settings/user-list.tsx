'use client';

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Trash2, Shield, User as UserIcon } from 'lucide-react';
import { deleteUser } from '@/lib/actions/users';
import { useToast } from '@/hooks/use-toast';

export function AdminUserList({ users }: { users: any[] }) {
    const { toast } = useToast();

    const handleDelete = async (id: string) => {
        if (!confirm('Bu kullanıcıyı silmek istediğinize emin misiniz?')) return;
        const res = await deleteUser(id);
        if (res.success) {
            toast({ title: 'Başarılı', description: 'Kullanıcı silindi.' });
        }
    };

    return (
        <div className="rounded-md border overflow-hidden">
            <Table>
                <TableHeader className="bg-slate-50">
                    <TableRow>
                        <TableHead>Ad Soyad</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Rol</TableHead>
                        <TableHead className="text-right">İşlem</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {users.map((user) => (
                        <TableRow key={user.id}>
                            <TableCell className="font-medium flex items-center gap-2">
                                <UserIcon className="h-4 w-4 text-slate-400" />
                                {user.fullName}
                            </TableCell>
                            <TableCell>{user.email}</TableCell>
                            <TableCell>
                                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${user.role === 'SUPER_ADMIN' ? 'bg-purple-50 text-purple-700' : 'bg-blue-50 text-blue-700'
                                    }`}>
                                    <Shield className="h-3 w-3" />
                                    {user.role}
                                </span>
                            </TableCell>
                            <TableCell className="text-right">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDelete(user.id)}
                                    className="text-red-500 hover:text-red-700 hover:bg-red-50"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
