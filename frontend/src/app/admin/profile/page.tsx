import { Metadata } from 'next'
import { ProfileView } from '@/components/profile/ProfileView'

export const metadata: Metadata = {
  title: 'Hồ sơ người dùng - MathMaster Quản trị',
  description: 'Quản lý thông tin tài khoản và cấu hình API Key cá nhân',
}

export default function AdminProfilePage() {
  return <ProfileView />
}
