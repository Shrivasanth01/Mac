"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  GraduationCap,
  Users,
  Calendar,
  Clock,
  CheckSquare,
  FileSpreadsheet,
  Receipt,
  Landmark,
  Briefcase,
  BookOpen,
  Bus,
  ShieldCheck,
  Settings,
  History,
  ChevronLeft,
  ChevronRight,
  School as SchoolIcon,
  Sparkles,
  BookMarked,
  Megaphone,
  UserCheck,
  Compass,
  Mail,
} from "lucide-react";

interface SidebarProps {
  userRoles?: string[];
  collapsed?: boolean;
  onToggle?: () => void;
  setCollapsed?: (val: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  userRoles = ["super_admin"],
  collapsed: controlledCollapsed,
  onToggle,
  setCollapsed: controlledSetCollapsed,
}) => {
  const pathname = usePathname();
  const [internalCollapsed, setInternalCollapsed] = useState(false);

  const isControlled = controlledCollapsed !== undefined;
  const collapsed = isControlled ? controlledCollapsed : internalCollapsed;

  const toggleCollapse = (value?: boolean) => {
    if (controlledSetCollapsed && value !== undefined) {
      controlledSetCollapsed(value);
    } else if (onToggle && value === undefined) {
      onToggle();
    } else if (controlledSetCollapsed) {
      controlledSetCollapsed(!collapsed);
    } else {
      setInternalCollapsed((prev) => (value !== undefined ? value : !prev));
    }
  };

  const isSuperAdminOrSchoolAdmin = userRoles.includes("super_admin") || userRoles.includes("school_admin");

  const navigation = [
    {
      group: "Overview",
      items: [
        { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
        { name: "Audit Trail", href: "/audit", icon: History, adminOnly: true },
      ],
    },
    {
      group: "Administration & Config",
      items: [
        { name: "School Settings", href: "/settings", icon: Settings, adminOnly: true },
        { name: "Roles & Permissions", href: "/roles", icon: ShieldCheck, adminOnly: true },
        { name: "User Directory", href: "/users", icon: Users, adminOnly: true },
      ],
    },
    {
      group: "Core ERP Modules",
      items: [
        { name: "Students Registry", href: "/students", icon: GraduationCap },
        { name: "Teachers & Faculty", href: "/teachers", icon: Users },
        { name: "Admissions Pipeline", href: "/admissions", icon: Sparkles },
        { name: "Academics & Classes", href: "/academics", icon: Calendar },
        { name: "Subjects & Curriculum", href: "/subjects", icon: BookMarked },
        { name: "Timetable Management", href: "/timetable", icon: Clock },
        { name: "Attendance", href: "/attendance", icon: CheckSquare },
        { name: "Exams & Results", href: "/examinations", icon: FileSpreadsheet },
        { name: "Fee Management", href: "/fees", icon: Receipt },
        { name: "Accounting Ledger", href: "/accounting", icon: Landmark },
        { name: "HR & Payroll", href: "/hr", icon: Briefcase },
        { name: "Library", href: "/library", icon: BookOpen },
        { name: "Transport Fleet", href: "/transport", icon: Bus },
      ],
    },
    {
      group: "Portals & Communications",
      items: [
        { name: "Teacher Workspace", href: "/teacher", icon: Briefcase },
        { name: "Parent Portal", href: "/parent", icon: UserCheck },
        { name: "Student Portal", href: "/portal", icon: Compass },
        { name: "Messages & Mail", href: "/messages", icon: Mail },
        { name: "Notice Board & Circulars", href: "/announcements", icon: Megaphone },
      ],
    },
  ];

  return (
    <aside
      className={`fixed top-0 left-0 z-40 h-screen transition-all duration-300 ease-in-out flex flex-col bg-white border-r border-[#E7DED5] ${
        collapsed ? "w-20" : "w-64"
      }`}
    >
      {/* School Brand Header */}
      <div
        className={`h-16 flex items-center border-b border-[#E7DED5] bg-[#FAF8F5] transition-all duration-300 ${
          collapsed
            ? "justify-center px-2 cursor-pointer hover:bg-[#F3EFEA]"
            : "justify-between px-4"
        }`}
        onClick={collapsed ? () => toggleCollapse(false) : undefined}
        title={collapsed ? "Click logo to expand sidebar" : undefined}
      >
        {!collapsed && (
          <div className="flex items-center gap-3 overflow-hidden">
            <Link
              href="/dashboard"
              className="w-10 h-10 rounded-lg bg-[#6F4E37] text-white flex items-center justify-center font-bold text-lg shadow-sm shrink-0 hover:bg-[#5A3E2C] transition-colors"
              title="Delhi Public International School"
            >
              <SchoolIcon className="w-5 h-5 text-[#FAF8F5]" />
            </Link>
            <Link href="/dashboard" className="truncate text-left group">
              <h1 className="font-semibold text-sm text-[#29231F] truncate leading-tight group-hover:text-[#6F4E37] transition-colors">
                Delhi Public Intl
              </h1>
              <p className="text-[11px] text-[#766B63] uppercase tracking-wider font-medium">
                Premium ERP
              </p>
            </Link>
          </div>
        )}

        {collapsed && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleCollapse(false);
            }}
            className="w-10 h-10 rounded-lg bg-[#6F4E37] text-white flex items-center justify-center font-bold shadow-sm hover:bg-[#5A3E2C] hover:scale-105 active:scale-95 transition-all cursor-pointer group"
            title="Click to expand navigation"
            aria-label="Expand sidebar"
          >
            <SchoolIcon className="w-5 h-5 text-[#FAF8F5] transition-transform group-hover:scale-110" />
          </button>
        )}

        <button
          type="button"
          onClick={() => toggleCollapse(!collapsed)}
          className={`p-1.5 rounded-md hover:bg-[#E8DCCF]/50 text-[#766B63] hover:text-[#4A3325] transition-colors cursor-pointer ${
            collapsed ? "hidden" : "block"
          }`}
          title="Minimize sidebar"
          aria-label="Minimize sidebar"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navigation.map((section, idx) => {
          const visibleItems = section.items.filter((item) => !item.adminOnly || isSuperAdminOrSchoolAdmin);
          if (visibleItems.length === 0) return null;

          return (
            <div key={idx} className="space-y-1">
              {!collapsed && (
                <p className="px-3 text-[10px] uppercase font-bold tracking-wider text-[#766B63]/80 mb-2">
                  {section.group}
                </p>
              )}
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href || pathname.startsWith(item.href + "/");

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.name : undefined}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                      isActive
                        ? "bg-[#6F4E37] text-white shadow-sm font-semibold"
                        : "text-[#766B63] hover:text-[#29231F] hover:bg-[#FAF8F5]"
                    } ${collapsed ? "justify-center" : ""}`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-white" : "text-[#766B63]"}`} />
                    {!collapsed && <span className="truncate">{item.name}</span>}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Footer Toggle when collapsed */}
      {collapsed && (
        <div className="p-3 border-t border-[#E7DED5] flex justify-center bg-[#FAF8F5]">
          <button
            type="button"
            onClick={() => toggleCollapse(false)}
            className="p-2 rounded-md hover:bg-[#E8DCCF]/50 text-[#766B63] hover:text-[#4A3325] transition-colors cursor-pointer"
            title="Expand sidebar"
            aria-label="Expand sidebar"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}
    </aside>
  );
};
