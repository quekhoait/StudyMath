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
import { useAuthStore } from '@/stores/authStore'
import { authApi } from '@/lib/api/auth'
import { GraduationCap, Loader2, UserCheck } from 'lucide-react'

const registerSchema = z.object({
  name: z.string().min(2, 'Họ tên phải có ít nhất 2 ký tự'),
  email: z.string().email('Email không đúng định dạng'),
  password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự'),
  password_confirmation: z.string(),
}).refine((data) => data.password === data.password_confirmation, {
  message: 'Mật khẩu xác nhận không khớp',
  path: ['password_confirmation'],
})

type RegisterFormValues = z.infer<typeof registerSchema>

export default function RegisterPage() {
  const router = useRouter()
  const { setUser, setToken } = useAuthStore()
  const [selectedRole, setSelectedRole] = useState<'student' | 'teacher'>('student')
  const [isLoading, setIsLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      password_confirmation: '',
    },
  })

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      setIsLoading(true)
      const res = await authApi.register(
        values.name,
        values.email,
        values.password,
        values.password_confirmation,
        selectedRole
      )
      setToken(res.token)
      setUser(res.user)
      toast.success(`Đăng ký thành công! Chào mừng ${res.user.name}`)
      if (res.user.role === 'admin' || res.user.role === 'teacher') {
        router.push('/admin/dashboard')
      } else {
        router.push('/dashboard')
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Đăng ký không thành công. Vui lòng thử lại.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogleSuccess = async (credential: string) => {
    try {
      setGoogleLoading(true)
      const res = await authApi.loginWithGoogle(credential)
      setToken(res.token)
      setUser(res.user)
      toast.success(`Đăng ký/Đăng nhập Google thành công!`)
      if (res.user.role === 'admin' || res.user.role === 'teacher') {
        router.push('/admin/dashboard')
      } else {
        router.push('/dashboard')
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Đăng ký Google thất bại.')
    } finally {
      setGoogleLoading(false)
    }
  }

  return (
    <div className="container mx-auto px-4 py-16 flex items-center justify-center">
      <Card className="w-full max-w-md border-slate-200 shadow-xl rounded-2xl">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-500/20">
            <GraduationCap className="h-7 w-7" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-slate-900">
            Tạo tài khoản MathMaster
          </CardTitle>
          <CardDescription className="text-xs text-slate-500">
            Tham gia cộng đồng học Toán THCS thông minh miễn phí
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Google Sign-in */}
          <div>
            <GoogleAuthButton
              onSuccess={handleGoogleSuccess}
              onError={(err) => toast.error(err)}
              text="signup_with"
              disabled={isLoading || googleLoading}
            />
          </div>

          <div className="relative flex items-center justify-center">
            <Separator className="w-full" />
            <span className="absolute bg-white px-2 text-[11px] text-slate-400 uppercase tracking-wider">
              Hoặc đăng ký bằng email
            </span>
          </div>

          {/* Chọn vai trò đăng ký */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 block">Bạn đăng ký tài khoản với tư cách:</label>
            <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl gap-1">
              <button
                type="button"
                onClick={() => setSelectedRole('student')}
                className={`py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                  selectedRole === 'student'
                    ? 'bg-white text-purple-600 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <GraduationCap className="h-4 w-4" /> Học sinh
              </button>
              <button
                type="button"
                onClick={() => setSelectedRole('teacher')}
                className={`py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                  selectedRole === 'teacher'
                    ? 'bg-white text-indigo-600 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <UserCheck className="h-4 w-4" /> Giáo viên
              </button>
            </div>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-slate-700">Họ và tên</FormLabel>
                    <FormControl>
                      <Input placeholder="Nguyễn Văn A" {...field} />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-slate-700">Email</FormLabel>
                    <FormControl>
                      <Input placeholder="hocsinh@example.com" type="email" {...field} />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-slate-700">Mật khẩu</FormLabel>
                    <FormControl>
                      <Input placeholder="Tối thiểu 6 ký tự" type="password" {...field} />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password_confirmation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-slate-700">Xác nhận mật khẩu</FormLabel>
                    <FormControl>
                      <Input placeholder="Nhập lại mật khẩu" type="password" {...field} />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                className={`w-full font-medium mt-2 ${
                  selectedRole === 'teacher'
                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                    : 'bg-purple-600 hover:bg-purple-700 text-white'
                }`}
                disabled={isLoading || googleLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Đang tạo tài khoản...
                  </>
                ) : (
                  `Đăng ký tài khoản ${selectedRole === 'teacher' ? 'Giáo viên' : 'Học sinh'}`
                )}
              </Button>
            </form>
          </Form>
        </CardContent>

        <CardFooter className="flex flex-col space-y-2 border-t pt-4 text-center">
          <p className="text-xs text-slate-500">
            Đã có tài khoản?{' '}
            <Link href="/login" className="font-semibold text-blue-600 hover:underline">
              Đăng nhập ngay
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  )
}

