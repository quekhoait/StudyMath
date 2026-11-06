'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Search, Lock, Unlock, Trash2, UserPlus, Users, Shield, GraduationCap, School } from 'lucide-react'
import { toast } from 'sonner'
import { apiClient } from '@/lib/api/client'

export default function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [currentRoleTab, setCurrentRoleTab] = useState('all')

  // Create User Modal State
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('123456')
  const [role, setRole] = useState('student')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const res = await apiClient.get('/users', {
        params: {
          role: currentRoleTab === 'all' ? undefined : currentRoleTab,
          search: search || undefined,
        },
      })
      if (res.data?.data?.items) {
        setUsers(res.data.data.items)
      } else if (Array.isArray(res.data?.data)) {
        setUsers(res.data.data)
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể tải danh sách người dùng.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [currentRoleTab])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    fetchUsers()
  }

  const handleToggleActive = async (user: any) => {
    try {
      const res = await apiClient.patch(`/users/${user.id}/toggle-active`)
      const updated = res.data?.data
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, is_active: updated?.is_active ?? !u.is_active } : u))
      )
      toast.success(res.data?.message || 'Cập nhật trạng thái thành công.')
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Lỗi khi cập nhật trạng thái.')
    }
  }

  const handleDeleteUser = async (user: any) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa tài khoản "${user.name}" (${user.email})?`)) {
      return
    }
    try {
      await apiClient.delete(`/users/${user.id}`)
      setUsers((prev) => prev.filter((u) => u.id !== user.id))
      toast.success(`Đã xóa người dùng ${user.name} thành công.`)
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể xóa người dùng này.')
    }
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !email.trim()) {
      toast.error('Vui lòng nhập đầy đủ họ tên và email.')
      return
    }

    try {
      setIsSubmitting(true)
      const res = await apiClient.post('/users', {
        name,
        email,
        password,
        role,
      })
      toast.success('Tạo tài khoản người dùng mới thành công!')
      setCreateDialogOpen(false)
      setName('')
      setEmail('')
      setPassword('123456')
      fetchUsers()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Tạo tài khoản thất bại.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const getRoleBadge = (roleName: string) => {
    switch (roleName) {
      case 'admin':
        return <Badge className="bg-purple-600 hover:bg-purple-700 text-white gap-1"><Shield className="h-3 w-3" /> Quản trị viên</Badge>
      case 'teacher':
        return <Badge className="bg-indigo-600 hover:bg-indigo-700 text-white gap-1"><School className="h-3 w-3" /> Giáo viên</Badge>
      default:
        return <Badge variant="outline" className="text-blue-600 border-blue-300 gap-1"><GraduationCap className="h-3 w-3" /> Học sinh</Badge>
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Users className="h-7 w-7 text-blue-600" /> Quản lý Người dùng
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Quản trị toàn bộ danh sách Học sinh, Giáo viên và Quản trị viên trong hệ thống MathMaster
          </p>
        </div>

        <Button
          onClick={() => setCreateDialogOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white text-xs gap-1.5 h-10 shadow-sm"
        >
          <UserPlus className="h-4 w-4" /> Thêm người dùng mới
        </Button>
      </div>

      {/* Tabs and Search Bar */}
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <Tabs
              value={currentRoleTab}
              onValueChange={setCurrentRoleTab}
              className="w-full md:w-auto"
            >
              <TabsList className="grid grid-cols-4 w-full md:w-[420px]">
                <TabsTrigger value="all" className="text-xs">Tất cả</TabsTrigger>
                <TabsTrigger value="student" className="text-xs">Học sinh</TabsTrigger>
                <TabsTrigger value="teacher" className="text-xs">Giáo viên</TabsTrigger>
                <TabsTrigger value="admin" className="text-xs">Quản trị viên</TabsTrigger>
              </TabsList>
            </Tabs>

            <form onSubmit={handleSearch} className="flex gap-2 max-w-md w-full">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Tìm theo họ tên hoặc email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 text-xs h-9"
                />
              </div>
              <Button type="submit" variant="secondary" size="sm" className="text-xs h-9">
                Tìm kiếm
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>

      {/* Users Data Table */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-slate-50">
            <TableRow>
              <TableHead className="text-xs font-semibold text-slate-600">Người dùng</TableHead>
              <TableHead className="text-xs font-semibold text-slate-600">Email</TableHead>
              <TableHead className="text-xs font-semibold text-slate-600">Vai trò</TableHead>
              <TableHead className="text-xs font-semibold text-slate-600">Hình thức đăng nhập</TableHead>
              <TableHead className="text-xs font-semibold text-slate-600">Trạng thái</TableHead>
              <TableHead className="text-xs font-semibold text-slate-600 text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-xs text-slate-400">
                  Đang tải danh sách người dùng...
                </TableCell>
              </TableRow>
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-xs text-slate-400">
                  Không tìm thấy người dùng nào phù hợp.
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => (
                <TableRow key={user.id} className="hover:bg-slate-50/80 transition-colors">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8 border border-slate-200">
                        <AvatarImage src={user.avatar} />
                        <AvatarFallback className="bg-blue-100 text-blue-700 font-bold text-xs">
                          {user.name?.charAt(0)?.toUpperCase() || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-semibold text-xs text-slate-900">{user.name}</div>
                        <div className="text-[11px] text-slate-400">ID: #{user.id}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-slate-600 font-mono">
                    {user.email}
                  </TableCell>
                  <TableCell>
                    {getRoleBadge(user.role)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="text-[10px] uppercase font-semibold">
                      {user.provider || 'local'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {user.is_active ? (
                      <Badge className="bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 border-emerald-300 text-[11px]">
                        ● Đang hoạt động
                      </Badge>
                    ) : (
                      <Badge className="bg-red-500/10 text-red-700 hover:bg-red-500/20 border-red-300 text-[11px]">
                        ✕ Đã bị khóa
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleToggleActive(user)}
                        className={`h-8 px-2 text-xs ${
                          user.is_active
                            ? 'text-amber-600 hover:text-amber-700 hover:bg-amber-50'
                            : 'text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50'
                        }`}
                        title={user.is_active ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                      >
                        {user.is_active ? (
                          <>
                            <Lock className="h-3.5 w-3.5 mr-1" /> Khóa
                          </>
                        ) : (
                          <>
                            <Unlock className="h-3.5 w-3.5 mr-1" /> Mở khóa
                          </>
                        )}
                      </Button>

                      {user.role !== 'admin' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDeleteUser(user)}
                          className="h-8 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
                          title="Xóa người dùng"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Create User Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-blue-600" /> Thêm người dùng mới
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Nhập thông tin chi tiết để cấp tài khoản đăng nhập vào hệ thống MathMaster.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateUser} className="space-y-4 pt-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Họ và tên *</label>
              <Input
                placeholder="Ví dụ: Nguyễn Văn Nam"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="text-xs h-9"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Địa chỉ Email *</label>
              <Input
                type="email"
                placeholder="nam.nguyen@mathmaster.vn"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="text-xs h-9"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Vai trò người dùng *</label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger className="text-xs h-9">
                  <SelectValue placeholder="Chọn vai trò" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="student" className="text-xs">Học sinh (Student)</SelectItem>
                  <SelectItem value="teacher" className="text-xs">Giáo viên (Teacher)</SelectItem>
                  <SelectItem value="admin" className="text-xs">Quản trị viên (Admin)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Mật khẩu khởi tạo</label>
              <Input
                type="text"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="text-xs h-9"
                placeholder="123456"
              />
              <p className="text-[10px] text-slate-400">Mặc định: 123456 (người dùng có thể tự đổi sau khi đăng nhập)</p>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCreateDialogOpen(false)}
                className="text-xs"
              >
                Hủy bỏ
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs"
              >
                {isSubmitting ? 'Đang tạo...' : 'Tạo tài khoản'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

