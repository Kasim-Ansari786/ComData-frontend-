import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  User,
  FolderKanban,
  CreditCard,
  FileText,
  Bell,
  MessageSquare,
  LogOut,
  AlertTriangle,
  Calendar
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";

// All nav items — role field controls visibility
const allNavigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard, roles: ["admin"] },
  { name: "Profile", href: "/profile", icon: User, roles: ["admin"] },
  { name: "Projects", href: "/projects", icon: FolderKanban, roles: ["admin", "client"] },
  { name: "Payments", href: "/payments", icon: CreditCard, roles: ["admin", "client"] },
  // { name: "Deliverables", href: "/deliverables", icon: FileText, roles: ["admin"] },
  { name: "Renewals", href: "/renewals", icon: Bell, roles: ["admin", "client"] },
  { name: "Support", href: "/support", icon: MessageSquare, roles: ["admin", "client"] },
];

const mockNotifications = [
  { id: 1, title: "Domain renewal due in 7 days", type: "renewal", icon: Calendar, href: "/renewals" },
  { id: 2, title: "Project 'Alpha' status updated", type: "project", icon: FolderKanban, href: "/projects" },
  { id: 3, title: "Payment failure alert!", type: "alert", icon: AlertTriangle, href: "/payments" },
];

export function Layout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  // Filter navigation items based on current user's role
  const userRole = user?.role || "client";
  const navigation = allNavigation.filter((item) => item.roles.includes(userRole));

  const handleLogout = () => {
    logout();
    navigate("/auth");
  };

  const getInitials = (name) => {
    if (!name || typeof name !== "string") return "U";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const username = user?.username || "User";
  const renewalCount = mockNotifications.length;

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <aside className="w-64 bg-sidebar border-r border-sidebar-border flex flex-col">
        <div className="p-6">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            ComData Portal
          </h1>
        </div>

        {/* User Info */}
        {user && (
          <div className="px-3 mb-4">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-sidebar-accent">
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-gradient-to-r from-primary to-secondary text-white">
                  {getInitials(user.name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-sidebar-foreground truncate">
                  {user.name}
                </p>
                <p className="text-xs text-sidebar-foreground/70 truncate">
                  @{user.username}
                </p>
              </div>
            </div>
          </div>
        )}

        <nav className="flex-1 px-3 space-y-1">
          {navigation.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.name}
                to={item.href}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-primary shadow-md"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-primary"
                )}
              >
                <item.icon className="h-5 w-5" />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-sidebar-border">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 w-full rounded-lg text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent/50 transition-all"
          >
            <LogOut className="h-5 w-5" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="p-8">
          {children}
        </div>
      </main>
    </div>
  );
}