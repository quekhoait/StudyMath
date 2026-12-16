'use client'

import { useState, useEffect } from 'react'
import {
  User as UserIcon,
  Mail,
  Lock,
  Key,
  Shield,
  Camera,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Eye,
  EyeOff,
  Sparkles,
  Loader2,
  Save,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/authStore'
import { authApi, type UpdateProfileRequest } from '@/lib/api/auth'
import { AiProviderSelector, hasKeyForProvider, type AiProviderType } from '@/components/ai/AiProviderSelector'
import { apiClient } from '@/lib/api/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function ProfileView() {
  const { user, setUser } = useAuthStore()

  // State thông tin cá nhân
  const [name, setName] = useState('')
  const [avatar, setAvatar] = useState('')
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const [isSavingProfile, setIsSavingProfile] = useState(false)

  // State đổi mật khẩu
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrentPass, setShowCurrentPass] = useState(false)
  const [showNewPass, setShowNewPass] = useState(false)
  const [showConfirmPass, setShowConfirmPass] = useState(false)
  const [isChangingPass, setIsChangingPass] = useState(false)

  // State AI Provider & API Key
  const [aiProvider, setAiProvider] = useState<AiProviderType>('gemini')
  const [geminiApiKey, setGeminiApiKey] = useState('')
  const [groqApiKey, setGroqApiKey] = useState('')
  const [showApiKey, setShowApiKey] = useState(false)
  const [isSavingApiKey, setIsSavingApiKey] = useState(false)

  useEffect(() => {
    if (user) {
      setName(user.name || '')
      setAvatar(user.avatar || '')
      setAiProvider(user.ai_provider === 'groq' ? 'groq' : 'gemini')
      setGeminiApiKey(user.gemini_api_key || '')
      setGroqApiKey(user.groq_api_key || '')
    }
  }, [user])

  // Tải ảnh đại diện lên Cloudinary
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error('Vui lòng chọn file hình ảnh (PNG, JPG, JPEG, WEBP)!')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Kích thước ảnh đại diện không vượt quá 5MB!')
      return
    }

    try {
      setIsUploadingAvatar(true)
      toast.info('Đang tải ảnh đại diện lên máy chủ...')
      const formData = new FormData()
      formData.append('file', file)
      formData.append('folder', 'studymath/avatars')

      const res = await apiClient.post('/upload', formData)
      const uploadedUrl = res.data?.data?.url
      if (uploadedUrl) {
        setAvatar(uploadedUrl)
        // Cập nhật luôn vào hồ sơ
        const updated = await authApi.updateProfile({ avatar: uploadedUrl })
        if (updated) {
          setUser({ ...user!, ...updated, avatar: uploadedUrl })
        }
        toast.success('Đã cập nhật ảnh đại diện thành công!')
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Tải ảnh đại diện thất bại.')
    } finally {
      setIsUploadingAvatar(false)
      e.target.value = ''
    }
  }

  // Cập nhật thông tin cơ bản (Tên & Avatar)
  const handleSaveBasicInfo = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error('Vui lòng nhập họ và tên của bạn!')
      return
    }

    try {
      setIsSavingProfile(true)
      const updated = await authApi.updateProfile({
        name: name.trim(),
        avatar: avatar.trim() || undefined,
      })
      if (updated) {
        setUser({ ...user!, ...updated })
      }
      toast.success('Đã cập nhật thông tin cá nhân thành công!')
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Cập nhật thông tin thất bại.')
    } finally {
      setIsSavingProfile(false)
    }
  }

  // Đổi mật khẩu (bắt buộc nhập mật khẩu cũ để xác thực)
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!currentPassword) {
      toast.error('Vui lòng nhập mật khẩu hiện tại!')
      return
    }
    if (!newPassword || newPassword.length < 6) {
      toast.error('Mật khẩu mới phải có ít nhất 6 ký tự!')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp!')
      return
    }

    try {
      setIsChangingPass(true)
      await authApi.updateProfile({
        current_password: currentPassword,
        new_password: newPassword,
      })
      toast.success('Đã đổi mật khẩu thành công!')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Đổi mật khẩu thất bại. Vui lòng kiểm tra lại mật khẩu cũ!')
    } finally {
      setIsChangingPass(false)
    }
  }

  const activeProvider = user?.ai_provider ?? 'gemini'
  const activeProviderLabel = activeProvider === 'groq' ? 'Groq' : 'Gemini'
  const hasApiKey = hasKeyForProvider(user, aiProvider)
  const currentInputKey = aiProvider === 'groq' ? groqApiKey : geminiApiKey
  const savedKey = aiProvider === 'groq' ? user?.groq_api_key : user?.gemini_api_key
  const hasNewKey = Boolean(currentInputKey.trim() && currentInputKey.trim() !== savedKey)
  const hasProviderChange = aiProvider !== activeProvider

  const handleSaveAiSettings = async (clearKey = false) => {
    if (!user) return
    const payload: UpdateProfileRequest = clearKey ? {} : { ai_provider: aiProvider }
    if (clearKey || hasNewKey) {
      const key = clearKey ? '' : currentInputKey.trim()
      if (aiProvider === 'groq') payload.groq_api_key = key
      else payload.gemini_api_key = key
    }

    setIsSavingApiKey(true)
    try {
      const updated = await authApi.updateProfile(payload)
      setUser(updated)
      toast.success(clearKey ? 'Đã xóa khóa API.' : 'Đã lưu cấu hình AI cho toàn bộ web.')
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể lưu cấu hình AI.')
    } finally {
      setIsSavingApiKey(false)
    }
  }

  const roleLabel =
    user?.role === 'admin'
      ? 'Quản trị viên (Admin)'
      : user?.role === 'teacher'
      ? 'Giáo viên (Teacher)'
      : 'Học sinh (Student)'

  const roleBadgeColor =
    user?.role === 'admin'
      ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400 border-rose-200'
      : user?.role === 'teacher'
      ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200'
      : 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200'

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      {/* Header Profile */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-neutral-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-neutral-50 flex items-center gap-2">
            <UserIcon className="h-6 w-6 text-indigo-600 dark:text-orange-500" />
            Hồ sơ cá nhân
          </h1>
          <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
            Quản lý thông tin tài khoản, mật khẩu bảo mật và cấu hình API Key cho tính năng AI
          </p>
        </div>
        <Badge className={`px-3 py-1 text-xs font-semibold ${roleBadgeColor}`}>
          {roleLabel}
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* CỘT TRÁI: Avatar & Tóm tắt */}
        <div className="md:col-span-1 space-y-4">
          <Card className="border-slate-200 dark:border-neutral-800 shadow-xs">
            <CardContent className="pt-6 text-center space-y-4">
              <div className="relative inline-block mx-auto">
                <Avatar className="h-28 w-28 border-4 border-white dark:border-neutral-800 shadow-md">
                  <AvatarImage src={avatar || user?.avatar || undefined} />
                  <AvatarFallback className="bg-gradient-to-tr from-indigo-600 to-purple-600 text-white font-bold text-2xl">
                    {user?.name?.slice(0, 2).toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <label
                  htmlFor="profile-avatar-upload"
                  className="absolute bottom-0 right-0 p-2 rounded-full bg-indigo-600 text-white shadow-md cursor-pointer hover:bg-indigo-700 active:scale-95 transition-all"
                  title="Thay đổi ảnh đại diện"
                >
                  {isUploadingAvatar ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Camera className="h-4 w-4" />
                  )}
                  <input
                    type="file"
                    id="profile-avatar-upload"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                    disabled={isUploadingAvatar}
                  />
                </label>
              </div>

              <div>
                <h3 className="font-bold text-slate-900 dark:text-neutral-100 text-base">
                  {user?.name || 'Chưa cập nhật tên'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-neutral-400 flex items-center justify-center gap-1 mt-0.5">
                  <Mail className="h-3 w-3" /> {user?.email}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-neutral-800 text-left space-y-2 text-xs">
                <div className="flex justify-between items-center text-slate-500 dark:text-neutral-400">
                  <span>Trạng thái:</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Đang hoạt động
                  </span>
                </div>
                <div className="flex justify-between items-center text-slate-500 dark:text-neutral-400">
                  <span>Phương thức:</span>
                  <span className="font-medium text-slate-700 dark:text-neutral-300 capitalize">
                    {user?.provider === 'google' ? 'Google OAuth' : 'Email & Mật khẩu'}
                  </span>
                </div>
                <div className="flex justify-between items-center text-slate-500 dark:text-neutral-400">
                  <span>Khóa API {activeProviderLabel}</span>
                  {hasKeyForProvider(user, activeProvider) ? (
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">Đã cấu hình</span>
                  ) : (
                    <span className="font-semibold text-amber-600 dark:text-amber-400">Chưa cấu hình</span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* CỘT PHẢI: Các Form cấu hình */}
        <div className="md:col-span-2 space-y-6">
          {/* 1. THÔNG TIN CÁ NHÂN */}
          <Card className="border-slate-200 dark:border-neutral-800 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
                <UserIcon className="h-4 w-4 text-indigo-600 dark:text-orange-500" />
                Thông tin tài khoản
              </CardTitle>
              <CardDescription className="text-xs">
                Cập nhật họ và tên hiển thị trong hệ thống. Email đăng nhập không thể thay đổi.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveBasicInfo} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="profile-name" className="text-xs font-semibold">
                    Họ và tên *
                  </Label>
                  <Input
                    id="profile-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nhập họ và tên của bạn..."
                    className="text-xs h-9"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="profile-email" className="text-xs font-semibold flex items-center justify-between">
                    <span>Email đăng nhập</span>
                    <span className="text-[11px] text-slate-400 font-normal flex items-center gap-1">
                      <Lock className="h-3 w-3" /> Không cho phép đổi email
                    </span>
                  </Label>
                  <Input
                    id="profile-email"
                    value={user?.email || ''}
                    disabled
                    readOnly
                    className="text-xs h-9 bg-slate-100 dark:bg-neutral-800 text-slate-500 dark:text-neutral-400 cursor-not-allowed"
                  />
                  <p className="text-[11px] text-slate-400">
                    Email là mã định danh tài khoản duy nhất của bạn để bảo mật và liên kết dữ liệu học tập.
                  </p>
                </div>

                <div className="pt-2 flex justify-end">
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isSavingProfile}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1.5"
                  >
                    {isSavingProfile ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang lưu...
                      </>
                    ) : (
                      <>
                        <Save className="h-3.5 w-3.5" /> Lưu thông tin
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card id="ai-settings" className="scroll-mt-20 border-purple-200 dark:border-purple-900/50 bg-gradient-to-b from-purple-50/40 via-white to-white dark:from-neutral-900 dark:via-neutral-900 dark:to-neutral-900 shadow-xs">
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <CardTitle className="text-base font-bold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-purple-600" />
                  Nhà cung cấp AI và API Key
                </CardTitle>
                <Badge variant="outline">Mặc định trên web · {activeProviderLabel}</Badge>
              </div>
              <CardDescription className="text-xs text-slate-600 dark:text-neutral-400">
                Lựa chọn này áp dụng cho MathBot, vẽ hình 2D/3D, tạo câu hỏi và quét đề PDF trên tài khoản của bạn.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <AiProviderSelector value={aiProvider} onChange={setAiProvider} disabled={isSavingApiKey} />

              {/* Bước 2: Hướng dẫn & dán API Key theo mô hình đã chọn */}
              {aiProvider === 'gemini' ? (
                <div className="p-3.5 bg-purple-100/60 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900/50 rounded-xl space-y-2 text-xs">
                  <div className="font-bold text-purple-950 dark:text-purple-300 flex items-center justify-between">
                    <span>Cách lấy Gemini API Key miễn phí từ Google:</span>
                    <a
                      href="https://aistudio.google.com/app/apikey"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-purple-700 dark:text-purple-400 hover:underline font-semibold"
                    >
                      Mở Google AI Studio <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <ol className="list-decimal list-inside text-purple-900/90 dark:text-purple-300/80 space-y-1 text-[11px]">
                    <li>Truy cập liên kết <strong>Google AI Studio</strong> ở trên và đăng nhập tài khoản Google.</li>
                    <li>Nhấn nút <strong>Create API key</strong> (Tạo khóa API mới).</li>
                    <li>Sao chép khóa vào ô bên dưới và nhấn <strong>Lưu cấu hình AI</strong>.</li>
                  </ol>
                </div>
              ) : (
                <div className="p-3.5 bg-indigo-100/60 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/50 rounded-xl space-y-2 text-xs">
                  <div className="font-bold text-indigo-950 dark:text-indigo-300 flex items-center justify-between">
                    <span>Cách lấy Groq API Key:</span>
                    <a
                      href="https://console.groq.com/keys"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-400 hover:underline font-semibold"
                    >
                      Mở Groq Console <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <ol className="list-decimal list-inside text-indigo-900/90 dark:text-indigo-300/80 space-y-1 text-[11px]">
                    <li>Truy cập <strong>Groq Console</strong> ở trên và đăng nhập tài khoản.</li>
                    <li>Vào mục <strong>API keys</strong> và nhấn <strong>Create new API key</strong>.</li>
                    <li>Sao chép khóa vào ô bên dưới và nhấn <strong>Lưu cấu hình AI</strong>.</li>
                  </ol>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="ai-api-key" className="text-xs font-semibold flex items-center justify-between">
                  <span>Dán {aiProvider === 'groq' ? 'Groq' : 'Gemini'} API Key của bạn</span>
                  {hasApiKey && (
                    <span className="text-[11px] text-emerald-600 font-medium">Đã lưu khóa</span>
                  )}
                </Label>
                <div className="relative">
                  <Input
                    id="ai-api-key"
                    type={showApiKey ? 'text' : 'password'}
                    value={currentInputKey}
                    disabled={isSavingApiKey}
                    onChange={(e) =>
                      aiProvider === 'groq'
                        ? setGroqApiKey(e.target.value)
                        : setGeminiApiKey(e.target.value)
                    }
                    placeholder={aiProvider === 'groq' ? 'gsk_...' : 'Khóa API từ Google AI Studio'}
                    className="text-xs h-9 pr-10 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-neutral-200 p-0.5"
                    title={showApiKey ? 'Ẩn khóa' : 'Xem khóa'}
                  >
                    {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                {hasApiKey ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isSavingApiKey}
                    onClick={() => handleSaveAiSettings(true)}
                    className="text-xs text-rose-600 hover:text-rose-700 border-rose-200 hover:bg-rose-50 gap-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Xóa khóa API
                  </Button>
                ) : (
                  <div />
                )}

                <Button
                  type="button"
                  size="sm"
                  disabled={isSavingApiKey || (!hasNewKey && !hasProviderChange)}
                  onClick={() => handleSaveAiSettings(false)}
                  className="bg-purple-600 hover:bg-purple-700 text-white text-xs gap-1.5 ml-auto"
                >
                  {isSavingApiKey ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang lưu...
                    </>
                  ) : (
                    <>
                      <Key className="h-3.5 w-3.5" /> Lưu cấu hình AI
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* 3. ĐỔI MẬT KHẨU */}
          <Card className="border-slate-200 dark:border-neutral-800 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
                <Shield className="h-4 w-4 text-indigo-600 dark:text-orange-500" />
                Đổi mật khẩu
              </CardTitle>
              <CardDescription className="text-xs">
                Để bảo đảm an toàn, bạn bắt buộc phải nhập đúng mật khẩu hiện tại trước khi thiết lập mật khẩu mới.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="current-pass" className="text-xs font-semibold">
                    Mật khẩu hiện tại *
                  </Label>
                  <div className="relative">
                    <Input
                      id="current-pass"
                      type={showCurrentPass ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Nhập mật khẩu hiện tại..."
                      className="text-xs h-9 pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPass(!showCurrentPass)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-neutral-200 p-0.5"
                    >
                      {showCurrentPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="new-pass" className="text-xs font-semibold">
                      Mật khẩu mới * (tối thiểu 6 ký tự)
                    </Label>
                    <div className="relative">
                      <Input
                        id="new-pass"
                        type={showNewPass ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Mật khẩu mới..."
                        className="text-xs h-9 pr-10"
                        required
                        minLength={6}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPass(!showNewPass)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-neutral-200 p-0.5"
                      >
                        {showNewPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="confirm-pass" className="text-xs font-semibold">
                      Xác nhận mật khẩu mới *
                    </Label>
                    <div className="relative">
                      <Input
                        id="confirm-pass"
                        type={showConfirmPass ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Nhập lại mật khẩu mới..."
                        className="text-xs h-9 pr-10"
                        required
                        minLength={6}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPass(!showConfirmPass)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-neutral-200 p-0.5"
                      >
                        {showConfirmPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isChangingPass}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1.5"
                  >
                    {isChangingPass ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang cập nhật...
                      </>
                    ) : (
                      <>
                        <Shield className="h-3.5 w-3.5" /> Đổi mật khẩu
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
