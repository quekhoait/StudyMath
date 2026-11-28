'use client'

import { useState, useEffect } from 'react'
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
import { GraduationCap, Loader2, UserCheck, Mail, CheckCircle2, Send } from 'lucide-react'

const registerSchema = z.object({
  name: z.string().min(2, 'Họ tên phải có ít nhất 2 ký tự'),
  email: z.string().email('Email không đúng định dạng'),
  otp: z.string().min(4, 'Vui lòng nhập mã OTP gồm 6 chữ số').max(10, 'Mã OTP không hợp lệ'),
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

  // State quản lý gửi và xác thực OTP
  const [isSendingOtp, setIsSendingOtp] = useState(false)
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [otpVerified, setOtpVerified] = useState(false)
  const [countdown, setCountdown] = useState(0)

  // Đếm ngược 60 giây gửi lại OTP
  useEffect(() => {
    let timer: any = null
    if (countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1)
      }, 1000)
    }
    return () => clearInterval(timer)
  }, [countdown])

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      otp: '',
      password: '',
      password_confirmation: '',
    },
  })

  // Hàm xử lý gửi mã OTP về email
  const handleSendOtp = async () => {
    const email = form.getValues('email')
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('Vui lòng nhập email hợp lệ trước khi nhận mã OTP!')
      form.setFocus('email')
      return
    }

    try {
      setIsSendingOtp(true)
      const res = await authApi.sendOtp(email)
      setOtpSent(true)
      setCountdown(60)
      toast.success(res.message || 'Mã OTP đã được gửi đến email của bạn. Vui lòng kiểm tra hộp thư!')
      form.setFocus('otp')
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Không thể gửi mã OTP. Vui lòng thử lại.')
    } finally {
      setIsSendingOtp(false)
    }
  }

  // Hàm xử lý xác thực mã OTP tức thì
  const handleVerifyOtp = async () => {
    const email = form.getValues('email')
    const otp = form.getValues('otp')

    if (!email) {
      toast.error('Vui lòng nhập email!')
      return
    }
    if (!otp || otp.length < 4) {
      toast.error('Vui lòng nhập đầy đủ mã OTP 6 chữ số!')
      form.setFocus('otp')
      return
    }

    try {
      setIsVerifyingOtp(true)
      const res = await authApi.verifyOtp(email, otp)
      setOtpVerified(true)
      toast.success(res.message || 'Xác thực email thành công!')
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Mã OTP không chính xác hoặc đã hết hạn!')
    } finally {
      setIsVerifyingOtp(false)
    }
  }

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      setIsLoading(true)
      const res = await authApi.register(
        values.name,
        values.email,
        values.password,
        values.password_confirmation,
        selectedRole,
        values.otp
      )
      setToken(res.token)
      setUser(res.user)
      toast.success(`Đăng ký thành công! Chào mừng ${res.user.name}`)
      if (res.user.role === 'admin' || res.user.role === 'teacher') {
        window.location.href = '/admin/dashboard'
      } else {
        window.location.href = '/dashboard'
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
      const res = await authApi.loginWithGoogle(credential, selectedRole)
      if (res.token && res.user) {
        setToken(res.token)
        setUser(res.user)
        toast.success(`Đăng ký/Đăng nhập Google thành công!`)
        if (res.user.role === 'admin' || res.user.role === 'teacher') {
          window.location.href = '/admin/dashboard'
        } else {
          window.location.href = '/dashboard'
        }
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Đăng ký Google thất bại.')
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
            Tạo tài khoản MathMaster
          </CardTitle>
          <CardDescription className="text-xs text-neutral-400">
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
            <Separator className="w-full bg-neutral-800" />
            <span className="absolute bg-neutral-900 px-2 text-[11px] text-neutral-500 uppercase tracking-wider">
              Hoặc đăng ký bằng email
            </span>
          </div>

          {/* Chọn vai trò đăng ký */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-neutral-300 block">Bạn đăng ký tài khoản với tư cách:</label>
            <div className="grid grid-cols-2 p-1 bg-neutral-800 rounded-xl gap-1 border border-neutral-700/60">
              <button
                type="button"
                onClick={() => setSelectedRole('student')}
                className={`py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                  selectedRole === 'student'
                    ? 'bg-orange-500 text-neutral-50 shadow-xs'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <GraduationCap className="h-4 w-4" /> Học sinh
              </button>
              <button
                type="button"
                onClick={() => setSelectedRole('teacher')}
                className={`py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                  selectedRole === 'teacher'
                    ? 'bg-orange-500 text-neutral-50 shadow-xs'
                    : 'text-neutral-400 hover:text-neutral-200'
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
                    <FormLabel className="text-xs font-semibold text-neutral-300">Họ và tên</FormLabel>
                    <FormControl>
                      <Input placeholder="Nguyễn Văn A" className="bg-neutral-800 border-neutral-700 text-neutral-50 placeholder:text-neutral-500 focus:border-orange-500" {...field} />
                    </FormControl>
                    <FormMessage className="text-xs text-rose-400" />
                  </FormItem>
                )}
              />

              {/* Ô NHẬP EMAIL VÀ NÚT GỬI OTP */}
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-neutral-300">Email</FormLabel>
                    <div className="flex gap-2">
                      <FormControl>
                        <Input
                          placeholder="hocsinh@example.com"
                          type="email"
                          disabled={otpVerified}
                          className="bg-neutral-800 border-neutral-700 text-neutral-50 placeholder:text-neutral-500 focus:border-orange-500"
                          {...field}
                        />
                      </FormControl>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleSendOtp}
                        disabled={isSendingOtp || countdown > 0 || otpVerified}
                        className="shrink-0 text-xs font-medium border-orange-500/40 text-orange-400 bg-neutral-800 hover:bg-neutral-700 hover:text-orange-300"
                      >
                        {isSendingOtp ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : countdown > 0 ? (
                          `Gửi lại (${countdown}s)`
                        ) : otpSent ? (
                          'Gửi lại mã'
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5 mr-1" /> Gửi OTP
                          </>
                        )}
                      </Button>
                    </div>
                    <FormMessage className="text-xs text-rose-400" />
                  </FormItem>
                )}
              />

              {/* Ô NHẬP MÃ XÁC THỰC OTP */}
              <FormField
                control={form.control}
                name="otp"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between">
                      <FormLabel className="text-xs font-semibold text-neutral-300">
                        Mã xác thực OTP (6 chữ số)
                      </FormLabel>
                      {otpVerified && (
                        <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Đã xác thực email
                        </span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <FormControl>
                        <Input
                          placeholder="Nhập 6 số gửi về email..."
                          maxLength={6}
                          disabled={otpVerified}
                          className={`font-mono tracking-widest text-sm bg-neutral-800 border-neutral-700 text-neutral-50 placeholder:text-neutral-500 focus:border-orange-500 ${
                            otpVerified ? 'border-emerald-500 bg-emerald-950/30 text-emerald-300' : ''
                          }`}
                          {...field}
                        />
                      </FormControl>
                      {!otpVerified && (
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={handleVerifyOtp}
                          disabled={isVerifyingOtp || !field.value || field.value.length < 4}
                          className="shrink-0 text-xs font-medium bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 border border-orange-500/30"
                        >
                          {isVerifyingOtp ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            'Xác thực'
                          )}
                        </Button>
                      )}
                    </div>
                    {otpSent && !otpVerified && (
                      <p className="text-[11px] text-neutral-400 mt-1">
                        Mã OTP đã được gửi đến email. Vui lòng kiểm tra hộp thư đến (hoặc thư mục Spam).
                      </p>
                    )}
                    <FormMessage className="text-xs text-rose-400" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-neutral-300">Mật khẩu</FormLabel>
                    <FormControl>
                      <Input placeholder="Tối thiểu 6 ký tự" type="password" className="bg-neutral-800 border-neutral-700 text-neutral-50 placeholder:text-neutral-500 focus:border-orange-500" {...field} />
                    </FormControl>
                    <FormMessage className="text-xs text-rose-400" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password_confirmation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-neutral-300">Xác nhận mật khẩu</FormLabel>
                    <FormControl>
                      <Input placeholder="Nhập lại mật khẩu" type="password" className="bg-neutral-800 border-neutral-700 text-neutral-50 placeholder:text-neutral-500 focus:border-orange-500" {...field} />
                    </FormControl>
                    <FormMessage className="text-xs text-rose-400" />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                className="w-full font-semibold mt-2 bg-orange-500 hover:bg-orange-400 text-neutral-50 shadow-md shadow-orange-500/20 transition-all"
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

        <CardFooter className="flex flex-col space-y-2 border-t border-neutral-800 pt-4 text-center">
          <p className="text-xs text-neutral-400">
            Đã có tài khoản?{' '}
            <Link href="/login" className="font-semibold text-orange-400 hover:underline">
              Đăng nhập ngay
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  )
}


