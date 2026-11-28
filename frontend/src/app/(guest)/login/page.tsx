'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Separator } from '@/components/ui/separator'
import { GoogleAuthButton } from '@/components/auth/GoogleAuthButton'
import { RoleSelectionModal } from '@/components/auth/RoleSelectionModal'
import { useAuthStore } from '@/stores/authStore'
import { authApi } from '@/lib/api/auth'
import { GraduationCap, Loader2 } from 'lucide-react'

const loginSchema = z.object({
  email: z.string().email('Email không đúng định dạng'),
  password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự'),
})

type LoginFormValues = z.infer<typeof loginSchema>

export default function LoginPage() {
  const router = useRouter()
  const { setUser, setToken } = useAuthStore()
  const [isLoading, setIsLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  // State chọn vai trò khi Google Auth lần đầu
  const [roleModalOpen, setRoleModalOpen] = useState(false)
  const [pendingGoogleData, setPendingGoogleData] = useState<{
    credential: string
    name?: string
    email?: string
    avatar?: string
  } | null>(null)

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  const onSubmit = async (values: LoginFormValues) => {
    try {
      setIsLoading(true)
      const res = await authApi.login(values.email, values.password)
      setToken(res.token)
      setUser(res.user)
      toast.success(`Chào mừng trở lại, ${res.user.name}!`)

      if (res.user.role === 'admin' || res.user.role === 'teacher') {
        window.location.href = '/admin/dashboard'
      } else {
        window.location.href = '/dashboard'
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogleSuccess = async (credential: string, role?: string) => {
    try {
      setGoogleLoading(true)
      const res = await authApi.loginWithGoogle(credential, role)

      // Nếu tài khoản chưa phân quyền (lần đầu đăng nhập)
      if (res.requires_role) {
        setPendingGoogleData({
          credential,
          name: res.name,
          email: res.email,
          avatar: res.avatar,
        })
        setRoleModalOpen(true)
        return
      }

      if (res.token && res.user) {
        setToken(res.token)
        setUser(res.user)
        toast.success(`Đăng nhập Google thành công! Chào ${res.user.name}`)

        if (res.user.role === 'admin' || res.user.role === 'teacher') {
          window.location.href = '/admin/dashboard'
        } else {
          window.location.href = '/dashboard'
        }
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Đăng nhập Google thất bại.')
    } finally {
      setGoogleLoading(false)
    }
  }

  const handleConfirmRole = async (selectedRole: 'student' | 'teacher') => {
    if (!pendingGoogleData) return
    try {
      setGoogleLoading(true)
      const res = await authApi.loginWithGoogle(pendingGoogleData.credential, selectedRole)
      if (res.token && res.user) {
        setRoleModalOpen(false)
        setToken(res.token)
        setUser(res.user)
        toast.success(`Thiết lập tài khoản thành công! Chào mừng ${res.user.name}`)
        if (res.user.role === 'admin' || res.user.role === 'teacher') {
          window.location.href = '/admin/dashboard'
        } else {
          window.location.href = '/dashboard'
        }
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Không thể thiết lập vai trò. Vui lòng thử lại.')
    } finally {
      setGoogleLoading(false)
    }
  }

  return (
    <div className="container mx-auto px-4 py-16 flex items-center justify-center">
      <Card className="w-full max-w-md bg-neutral-900 border-neutral-800 shadow-2xl rounded-2xl text-neutral-50">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500 text-neutral-50 shadow-md shadow-orange-500/20">
            <GraduationCap className="h-7 w-7" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-neutral-50">
            Đăng nhập MathMaster
          </CardTitle>
          <CardDescription className="text-xs text-neutral-400">
            Chào mừng bạn quay trở lại! Hãy đăng nhập để tiếp tục hành trình học Toán.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Google Sign-in */}
          <div>
            <GoogleAuthButton
              onSuccess={handleGoogleSuccess}
              onError={(err) => toast.error(err)}
              disabled={isLoading || googleLoading}
            />
          </div>

          <div className="relative flex items-center justify-center">
            <Separator className="w-full bg-neutral-800" />
            <span className="absolute bg-neutral-900 px-2 text-[11px] text-neutral-500 uppercase tracking-wider">
              Hoặc dùng email
            </span>
          </div>

          {/* Regular Login Form */}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-neutral-300">Email</FormLabel>
                    <FormControl>
                      <Input placeholder="hocsinh@example.com" type="email" className="bg-neutral-800 border-neutral-700 text-neutral-50 placeholder:text-neutral-500 focus:border-orange-500" {...field} />
                    </FormControl>
                    <FormMessage className="text-xs text-rose-400" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between">
                      <FormLabel className="text-xs font-semibold text-neutral-300">Mật khẩu</FormLabel>
                      <Link href="#" className="text-xs text-orange-400 hover:underline">
                        Quên mật khẩu?
                      </Link>
                    </div>
                    <FormControl>
                      <Input placeholder="••••••••" type="password" className="bg-neutral-800 border-neutral-700 text-neutral-50 placeholder:text-neutral-500 focus:border-orange-500" {...field} />
                    </FormControl>
                    <FormMessage className="text-xs text-rose-400" />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                className="w-full bg-orange-500 hover:bg-orange-400 text-neutral-50 font-semibold shadow-md shadow-orange-500/20 transition-all"
                disabled={isLoading || googleLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Đang đăng nhập...
                  </>
                ) : (
                  'Đăng nhập'
                )}
              </Button>
            </form>
          </Form>
        </CardContent>

        <CardFooter className="flex flex-col space-y-2 border-t border-neutral-800 pt-4 text-center">
          <p className="text-xs text-neutral-400">
            Chưa có tài khoản?{' '}
            <Link href="/register" className="font-semibold text-orange-400 hover:underline">
              Đăng ký ngay
            </Link>
          </p>
        </CardFooter>
      </Card>

      {/* Modal chọn vai trò nếu lần đầu đăng nhập Google */}
      <RoleSelectionModal
        open={roleModalOpen}
        onOpenChange={setRoleModalOpen}
        userName={pendingGoogleData?.name}
        userEmail={pendingGoogleData?.email}
        userAvatar={pendingGoogleData?.avatar}
        onConfirmRole={handleConfirmRole}
        isLoading={googleLoading}
      />
    </div>
  )
}

