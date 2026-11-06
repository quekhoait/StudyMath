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
        router.push('/admin/dashboard')
      } else {
        router.push('/dashboard')
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.')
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
      toast.success(`Đăng nhập Google thành công! Chào ${res.user.name}`)

      if (res.user.role === 'admin' || res.user.role === 'teacher') {
        router.push('/admin/dashboard')
      } else {
        router.push('/dashboard')
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Đăng nhập Google thất bại.')
    } finally {
      setGoogleLoading(false)
    }
  }

  return (
    <div className="container mx-auto px-4 py-16 flex items-center justify-center">
      <Card className="w-full max-w-md border-slate-200 shadow-xl rounded-2xl">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20">
            <GraduationCap className="h-7 w-7" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-slate-900">
            Đăng nhập MathMaster
          </CardTitle>
          <CardDescription className="text-xs text-slate-500">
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
            <Separator className="w-full" />
            <span className="absolute bg-white px-2 text-[11px] text-slate-400 uppercase tracking-wider">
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
                    <div className="flex items-center justify-between">
                      <FormLabel className="text-xs font-semibold text-slate-700">Mật khẩu</FormLabel>
                      <Link href="#" className="text-xs text-blue-600 hover:underline">
                        Quên mật khẩu?
                      </Link>
                    </div>
                    <FormControl>
                      <Input placeholder="••••••••" type="password" {...field} />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium"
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

        <CardFooter className="flex flex-col space-y-2 border-t pt-4 text-center">
          <p className="text-xs text-slate-500">
            Chưa có tài khoản?{' '}
            <Link href="/register" className="font-semibold text-blue-600 hover:underline">
              Đăng ký ngay
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  )
}

