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
  Bell,
  Building2,
  Boxes,
  BarChart3,
  Activity,
} from "lucide-react";

interface SidebarProps {
  userRoles?: string[];
  collapsed?: boolean;
  onToggle?: () => void;
  setCollapsed?: (val: boolean) => void;
  mobileOpen?: boolean;
  setMobileOpen?: (val: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  userRoles = ["super_admin"],
  collapsed: controlledCollapsed,
  onToggle,
  setCollapsed: controlledSetCollapsed,
  mobileOpen = false,
  setMobileOpen,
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

  const isSuperAdminOrSchoolAdmin =
    userRoles.includes("super_admin") ||
    userRoles.includes("school_admin") ||
    userRoles.includes("principal");
  const isTeacher = userRoles.includes("teacher") || userRoles.includes("class_teacher");
  const isParent = userRoles.includes("parent");
  const isStudent = userRoles.includes("student");

  // Determine home link according to role
  const homeHref = isSuperAdminOrSchoolAdmin
    ? "/dashboard"
    : isTeacher
    ? "/teacher"
    : isParent
    ? "/parent"
    : isStudent
    ? "/portal"
    : "/dashboard";

  // Build role-aware navigation sections
  const navigation: { group: string; items: { name: string; href: string; icon: any }[] }[] = [];

  if (isSuperAdminOrSchoolAdmin) {
    navigation.push(
      {
        group: "Overview",
        items: [
          { name: "Executive Dashboard", href: "/dashboard", icon: LayoutDashboard },
          { name: "System Monitoring", href: "/monitoring", icon: Activity },
          { name: "Reports & Analytics", href: "/reports", icon: BarChart3 },
          { name: "Audit Trail", href: "/audit", icon: History },
        ],
      },
      {
        group: "Administration & Config",
        items: [
          { name: "School Settings", href: "/settings", icon: Settings },
          { name: "Roles & Permissions", href: "/roles", icon: ShieldCheck },
          { name: "User Directory", href: "/users", icon: Users },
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
          { name: "Hostel & Housing", href: "/hostel", icon: Building2 },
          { name: "Inventory & Assets", href: "/inventory", icon: Boxes },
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
          { name: "Notifications Center", href: "/notifications", icon: Bell },
        ],
      }
    );
  } else {
    // Non-admin portal view
    if (isTeacher) {
      navigation.push({
        group: "Teacher Center",
        items: [
          { name: "Teacher Workspace", href: "/teacher", icon: Briefcase },
        ],
      });
      navigation.push({
        group: "Academic & Classes",
        items: [
          { name: "Attendance Marking", href: "/attendance", icon: CheckSquare },
          { name: "Exams & Marks Entry", href: "/examinations", icon: FileSpreadsheet },
          { name: "Timetable", href: "/timetable", icon: Clock },
          { name: "Subjects & Curriculum", href: "/subjects", icon: BookMarked },
        ],
      });
    }

    if (isParent) {
      navigation.push({
        group: "Parent Center",
        items: [
          { name: "Parent Portal", href: "/parent", icon: UserCheck },
        ],
      });
    }

    if (isStudent) {
      navigation.push({
        group: "Student Center",
        items: [
          { name: "Student Portal", href: "/portal", icon: Compass },
        ],
      });
    }

    // Shared communication group
    navigation.push({
      group: "Communications",
      items: [
        { name: "Messages & Mail", href: "/messages", icon: Mail },
        { name: "Notice Board & Circulars", href: "/announcements", icon: Megaphone },
        { name: "Notifications Center", href: "/notifications", icon: Bell },
      ],
    });
  }

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen?.(false)}
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-40 md:hidden transition-opacity"
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-50 h-screen transition-all duration-300 ease-in-out flex flex-col bg-white border-r border-[#E7DED5] ${
          mobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full md:translate-x-0"
        } ${collapsed ? "md:w-20 w-64" : "w-64"}`}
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
                href={homeHref}
                onClick={() => setMobileOpen?.(false)}
                className="w-10 h-10 rounded-lg bg-[#6F4E37] text-white flex items-center justify-center font-bold text-lg shadow-sm shrink-0 hover:bg-[#5A3E2C] transition-colors"
                title="Delhi Public International School"
              >
                <SchoolIcon className="w-5 h-5 text-[#FAF8F5]" />
              </Link>
              <Link
                href={homeHref}
                onClick={() => setMobileOpen?.(false)}
                className="truncate text-left group"
              >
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
            className={`p-1.5 rounded-md hover:bg-[#E8DCCF]/50 text-[#766B63] hover:text-[#4A3325] transition-colors cursor-pointer hidden md:block ${
              collapsed ? "md:hidden" : ""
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
            if (section.items.length === 0) return null;

            return (
              <div key={idx} className="space-y-1">
                {!collapsed && (
                  <p className="px-3 text-[10px] uppercase font-bold tracking-wider text-[#766B63]/80 mb-2">
                    {section.group}
                  </p>
                )}
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href || pathname.startsWith(item.href + "/");

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen?.(false)}
                      title={collapsed ? item.name : undefined}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                        isActive
                          ? "bg-[#6F4E37] text-white shadow-sm font-semibold"
                          : "text-[#766B63] hover:text-[#29231F] hover:bg-[#FAF8F5]"
                      } ${collapsed ? "md:justify-center" : ""}`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-white" : "text-[#766B63]"}`} />
                      {(!collapsed || mobileOpen) && <span className="truncate">{item.name}</span>}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Footer Toggle when collapsed */}
        {collapsed && (
          <div className="p-3 border-t border-[#E7DED5] hidden md:flex justify-center bg-[#FAF8F5]">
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
    </>
  );
};
