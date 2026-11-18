import { Metadata } from 'next'
import { ProfileView } from '@/components/profile/ProfileView'

export const metadata: Metadata = {
  title: 'Hồ sơ cá nhân - MathMaster',
  description: 'Quản lý thông tin tài khoản và cấu hình API Key cá nhân',
}

export default function StudentProfilePage() {
  return <ProfileView />
}
