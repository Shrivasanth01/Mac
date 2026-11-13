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
  Layers,
} from "lucide-react";
import { SchoolData } from "@/lib/api";
import { MMLogo } from "../ui/MMLogo";

interface SidebarProps {
  userRoles?: string[];
  school?: SchoolData | null;
  collapsed?: boolean;
  onToggle?: () => void;
  setCollapsed?: (val: boolean) => void;
  mobileOpen?: boolean;
  setMobileOpen?: (val: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  userRoles = ["super_admin"],
  school,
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
    userRoles.includes("school_admin");
  const isPrincipal = userRoles.includes("principal");
  const isTeacher = userRoles.includes("teacher") || userRoles.includes("class_teacher");
  const isAccountant = userRoles.includes("accountant");
  const isLibrarian = userRoles.includes("librarian");
  const isTransport = userRoles.includes("transport_manager");
  const isParent = userRoles.includes("parent");
  const isStudent = userRoles.includes("student");

  // Determine home link according to role
  const homeHref = isSuperAdminOrSchoolAdmin || isPrincipal
    ? "/dashboard"
    : isTeacher
    ? "/teacher"
    : isAccountant
    ? "/fees"
    : isLibrarian
    ? "/library"
    : isTransport
    ? "/transport"
    : isParent
    ? "/parent"
    : isStudent
    ? "/portal"
    : "/dashboard";

  const institutionName = school?.name || "MM Model School";

  // Build role-aware navigation sections
  const navigation: { group: string; items: { name: string; href: string; icon: any }[] }[] = [];

  if (isSuperAdminOrSchoolAdmin || isPrincipal) {
    navigation.push(
      {
        group: "Command Center",
        items: [
          { name: "Executive Overview", href: "/dashboard", icon: LayoutDashboard },
          { name: "Reports & Analytics", href: "/reports", icon: BarChart3 },
          { name: "System Monitoring", href: "/monitoring", icon: Activity },
          { name: "Audit Trail", href: "/audit", icon: History },
        ],
      },
      {
        group: "Academic Governance",
        items: [
          { name: "Students Registry", href: "/students", icon: GraduationCap },
          { name: "Teachers & Faculty", href: "/teachers", icon: Users },
          { name: "Admissions Pipeline", href: "/admissions", icon: Sparkles },
          { name: "Academics & Classes", href: "/academics", icon: Calendar },
          { name: "Subjects & Curriculum", href: "/subjects", icon: BookMarked },
          { name: "Timetable Management", href: "/timetable", icon: Clock },
          { name: "Attendance Tracking", href: "/attendance", icon: CheckSquare },
          { name: "Exams & Results", href: "/examinations", icon: FileSpreadsheet },
        ],
      },
      {
        group: "Financial & Logistics",
        items: [
          { name: "Fee Management", href: "/fees", icon: Receipt },
          { name: "Accounting Ledger", href: "/accounting", icon: Landmark },
          { name: "Library Catalogue", href: "/library", icon: BookOpen },
          { name: "Transport Fleet", href: "/transport", icon: Bus },
          { name: "Hostel & Housing", href: "/hostel", icon: Building2 },
          { name: "Inventory & Assets", href: "/inventory", icon: Boxes },
        ],
      },
      {
        group: "Institutional Portals",
        items: [
          { name: "Teacher Workspace", href: "/teacher", icon: Briefcase },
          { name: "Parent Portal", href: "/parent", icon: UserCheck },
          { name: "Student Portal", href: "/portal", icon: Compass },
          { name: "School Circulars", href: "/announcements", icon: Megaphone },
          { name: "Internal Messages", href: "/messages", icon: Mail },
          { name: "Notifications Hub", href: "/notifications", icon: Bell },
        ],
      },
      {
        group: "System Administration",
        items: [
          { name: "School Settings", href: "/settings", icon: Settings },
          { name: "Roles & Permissions", href: "/roles", icon: ShieldCheck },
          { name: "User Accounts", href: "/users", icon: Users },
        ],
      }
    );
  } else if (isAccountant) {
    navigation.push(
      {
        group: "Finance Command",
        items: [
          { name: "Fees & Invoices", href: "/fees", icon: Receipt },
          { name: "Accounting Ledger", href: "/accounting", icon: Landmark },
          { name: "Financial Reports", href: "/reports", icon: BarChart3 },
        ],
      },
      {
        group: "Institutional",
        items: [
          { name: "Students Registry", href: "/students", icon: GraduationCap },
          { name: "School Circulars", href: "/announcements", icon: Megaphone },
          { name: "Internal Messages", href: "/messages", icon: Mail },
        ],
      }
    );
  } else if (isLibrarian) {
    navigation.push(
      {
        group: "Library Operations",
        items: [
          { name: "Book Catalogue", href: "/library", icon: BookOpen },
          { name: "Students Directory", href: "/students", icon: GraduationCap },
        ],
      },
      {
        group: "Institutional",
        items: [
          { name: "School Circulars", href: "/announcements", icon: Megaphone },
          { name: "Internal Messages", href: "/messages", icon: Mail },
          { name: "Notifications", href: "/notifications", icon: Bell },
        ],
      }
    );
  } else if (isTransport) {
    navigation.push(
      {
        group: "Transport Logistics",
        items: [
          { name: "Fleet & Routes", href: "/transport", icon: Bus },
          { name: "Students Directory", href: "/students", icon: GraduationCap },
        ],
      },
      {
        group: "Institutional",
        items: [
          { name: "School Circulars", href: "/announcements", icon: Megaphone },
          { name: "Internal Messages", href: "/messages", icon: Mail },
          { name: "Notifications", href: "/notifications", icon: Bell },
        ],
      }
    );
  } else if (isTeacher) {
    navigation.push(
      {
        group: "Educator Workspace",
        items: [
          { name: "Teacher Dashboard", href: "/teacher", icon: Briefcase },
          { name: "Daily Attendance", href: "/attendance", icon: CheckSquare },
          { name: "Exams & Marks Entry", href: "/examinations", icon: FileSpreadsheet },
          { name: "Weekly Timetable", href: "/timetable", icon: Clock },
          { name: "Subjects & Curriculum", href: "/subjects", icon: BookMarked },
        ],
      },
      {
        group: "Communications",
        items: [
          { name: "School Circulars", href: "/announcements", icon: Megaphone },
          { name: "Internal Messages", href: "/messages", icon: Mail },
          { name: "Notifications", href: "/notifications", icon: Bell },
        ],
      }
    );
  } else if (isParent) {
    navigation.push(
      {
        group: "Parent Dashboard",
        items: [
          { name: "Children Overview", href: "/parent", icon: UserCheck },
          { name: "School Circulars", href: "/announcements", icon: Megaphone },
          { name: "Direct Messages", href: "/messages", icon: Mail },
          { name: "Notifications", href: "/notifications", icon: Bell },
        ],
      }
    );
  } else if (isStudent) {
    navigation.push(
      {
        group: "Student Learning",
        items: [
          { name: "Student Portal", href: "/portal", icon: Compass },
          { name: "School Circulars", href: "/announcements", icon: Megaphone },
          { name: "Direct Messages", href: "/messages", icon: Mail },
          { name: "Notifications", href: "/notifications", icon: Bell },
        ],
      }
    );
  }

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen?.(false)}
          className="fixed inset-0 bg-[#29231F]/50 backdrop-blur-xs z-40 md:hidden transition-opacity"
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-50 h-screen transition-all duration-300 ease-in-out flex flex-col bg-white border-r border-[#EBE3DA] ${
          mobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full md:translate-x-0"
        } ${collapsed ? "md:w-20 w-64" : "w-64"}`}
      >
        {/* Brand Header */}
        <div
          className={`h-16 flex items-center border-b border-[#EBE3DA] bg-[#F7F4EF] transition-all duration-300 ${
            collapsed
              ? "justify-center px-2 cursor-pointer hover:bg-white"
              : "justify-between px-4"
          }`}
          onClick={collapsed ? () => toggleCollapse(false) : undefined}
          title={collapsed ? "Click to expand navigation" : undefined}
        >
          <MMLogo
            variant={collapsed ? "compact" : "sidebar"}
            collapsed={collapsed}
            institutionName={institutionName}
            subtitle="MM Education Suite"
            href={homeHref}
          />

          {!collapsed && (
            <button
              type="button"
              onClick={() => toggleCollapse(true)}
              className="p-1.5 rounded-lg hover:bg-white text-[#A58A73] hover:text-[#33271F] transition-colors cursor-pointer hidden md:block"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {navigation.map((section, idx) => {
            if (section.items.length === 0) return null;

            return (
              <div key={idx} className="space-y-1">
                {!collapsed && (
                  <p className="px-3 text-[10px] uppercase font-semibold tracking-wider text-[#A58A73] mb-1.5">
                    {section.group}
                  </p>
                )}
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen?.(false)}
                      title={collapsed ? item.name : undefined}
                      className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                        isActive
                          ? "bg-[#76533E] text-white shadow-xs font-semibold"
                          : "text-[#33271F] hover:text-[#76533E] hover:bg-[#F7F4EF]"
                      } ${collapsed ? "md:justify-center px-2" : ""}`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-white" : "text-[#A58A73]"}`} />
                      {(!collapsed || mobileOpen) && <span className="truncate">{item.name}</span>}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Footer Expand Action when Collapsed */}
        {collapsed && (
          <div className="p-3 border-t border-[#EBE3DA] hidden md:flex justify-center bg-[#F7F4EF]">
            <button
              type="button"
              onClick={() => toggleCollapse(false)}
              className="p-2 rounded-lg hover:bg-white text-[#A58A73] hover:text-[#33271F] transition-colors cursor-pointer"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </>
  );
};
