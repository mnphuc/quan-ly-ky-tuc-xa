import { useNavigate, useLocation } from 'react-router'
import { useState } from 'react'
import { PasswordDialog } from '@/features/auth/PasswordDialog'
import { KeyRound, LogOut } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { useAuth } from '@/hooks/useAuth'
import { ROLE_LABELS } from '@/lib/constants'
import { getNavTitle } from './navigation'

function getInitials(name: string | undefined) {
  if (!name) return 'U'
  const parts = name.trim().split(/\s+/)
  return parts[parts.length - 1].charAt(0).toUpperCase()
}

export function Header() {
  const { user, role, logout } = useAuth()
  const [changing, setChanging] = useState(false)
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur">
      <SidebarTrigger />
      <Separator orientation="vertical" className="mx-1 h-5" />
      <span className="text-sm font-medium">{getNavTitle(pathname)}</span>
      <div className="ml-auto">
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 rounded-md p-1 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
            <Avatar>
              <AvatarFallback>{getInitials(user?.fullName)}</AvatarFallback>
            </Avatar>
            <div className="hidden flex-col text-left text-xs leading-tight sm:flex">
              <span className="font-medium">{user?.fullName}</span>
              <span className="text-muted-foreground">
                {role ? ROLE_LABELS[role] : ''}
              </span>
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="flex flex-col">
              <span>{user?.fullName}</span>
              <span className="text-xs font-normal text-muted-foreground">
                {user?.email}
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setChanging(true)}>
              <KeyRound /> Đổi mật khẩu
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={handleLogout}>
              <LogOut />
              Đăng xuất
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {changing && <PasswordDialog close={() => setChanging(false)} />}
    </header>
  )
}
