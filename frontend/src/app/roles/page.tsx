"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api, RoleData, PermissionData } from "@/lib/api";
import {
  ShieldCheck,
  Lock,
  CheckCircle2,
  AlertCircle,
  Save,
  Search,
  Check,
  Loader2,
  ShieldAlert
} from "lucide-react";

export default function RolesPermissionsPage() {
  const [roles, setRoles] = useState<RoleData[]>([]);
  const [permissions, setPermissions] = useState<PermissionData[]>([]);
  const [selectedRole, setSelectedRole] = useState<RoleData | null>(null);
  const [selectedPermIds, setSelectedPermIds] = useState<number[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const [rolesData, permsData] = await Promise.all([
        api.getRoles(),
        api.getPermissions(),
      ]);
      setRoles(rolesData);
      setPermissions(permsData);

      if (rolesData.length > 0 && !selectedRole) {
        setSelectedRole(rolesData[0]);
        setSelectedPermIds(rolesData[0].permissions.map((p) => p.id));
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to load roles and permissions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSelectRole = (r: RoleData) => {
    setSelectedRole(r);
    setSelectedPermIds(r.permissions.map((p) => p.id));
    setSuccessMsg(null);
    setErrorMsg(null);
  };

  const togglePermission = (permId: number) => {
    if (selectedPermIds.includes(permId)) {
      setSelectedPermIds(selectedPermIds.filter((id) => id !== permId));
    } else {
      setSelectedPermIds([...selectedPermIds, permId]);
    }
  };

  const handleSelectAllInModule = (modulePerms: PermissionData[]) => {
    const moduleIds = modulePerms.map((p) => p.id);
    const allSelected = moduleIds.every((id) => selectedPermIds.includes(id));

    if (allSelected) {
      setSelectedPermIds(selectedPermIds.filter((id) => !moduleIds.includes(id)));
    } else {
      const union = Array.from(new Set([...selectedPermIds, ...moduleIds]));
      setSelectedPermIds(union);
    }
  };

  const handleSave = async () => {
    if (!selectedRole) return;
    setSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);
    try {
      await api.assignRolePermissions(selectedRole.id, selectedPermIds);
      setSuccessMsg(`Permissions successfully saved for role "${selectedRole.name}".`);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update role permissions");
    } finally {
      setSaving(false);
    }
  };

  // Group permissions by module
  const groupedPerms: Record<string, PermissionData[]> = {};
  permissions.forEach((p) => {
    if (!groupedPerms[p.module]) {
      groupedPerms[p.module] = [];
    }
    groupedPerms[p.module].push(p);
  });

  const filteredRoles = roles.filter(
    (r) =>
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.slug.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold text-[#29231F] tracking-tight">
            Role-Based Access Control (RBAC) Matrix
          </h1>
          <p className="text-xs text-[#766B63] mt-0.5">
            17 System user roles with granular permission policies enforced independently across backend API endpoints.
          </p>
        </div>

        {successMsg && (
          <div className="p-3 rounded-xl bg-[#387A54]/10 border border-[#387A54]/20 flex items-center gap-2.5 text-xs text-[#387A54]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-xl bg-[#B54747]/10 border border-[#B54747]/20 flex items-center gap-2.5 text-xs text-[#B54747]">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Roles List (17 Roles) */}
          <div className="lg:col-span-4 space-y-3">
            <div className="card-premium p-3">
              <div className="relative mb-2">
                <Search className="w-3.5 h-3.5 text-[#766B63] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter roles..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                />
              </div>

              <div className="space-y-1 max-h-[580px] overflow-y-auto pr-1">
                {filteredRoles.map((r) => {
                  const isSelected = selectedRole?.id === r.id;
                  return (
                    <button
                      key={r.id}
                      onClick={() => handleSelectRole(r)}
                      className={`w-full text-left p-2.5 rounded-lg text-xs transition-all flex items-start justify-between gap-2 ${
                        isSelected
                          ? "bg-[#6F4E37] text-white shadow-xs font-semibold"
                          : "hover:bg-[#FAF8F5] text-[#29231F] border border-transparent hover:border-[#E7DED5]"
                      }`}
                    >
                      <div>
                        <p className="font-semibold leading-tight">{r.name}</p>
                        <p
                          className={`text-[10px] mt-0.5 line-clamp-1 ${
                            isSelected ? "text-[#FAF8F5]/80" : "text-[#766B63]"
                          }`}
                        >
                          {r.description || r.slug}
                        </p>
                      </div>
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded uppercase font-bold shrink-0 ${
                          isSelected
                            ? "bg-white/20 text-white"
                            : "bg-[#E8DCCF]/60 text-[#4A3325]"
                        }`}
                      >
                        {r.permissions.length} perms
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Permissions Matrix Editor */}
          <div className="lg:col-span-8">
            <div className="card-premium p-6">
              {selectedRole ? (
                <div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E7DED5] mb-5">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-bold text-[#29231F]">
                          {selectedRole.name} Permissions
                        </h2>
                        <span className="text-[10px] px-2 py-0.5 bg-[#6F4E37]/10 text-[#6F4E37] font-semibold rounded">
                          slug: {selectedRole.slug}
                        </span>
                      </div>
                      <p className="text-xs text-[#766B63] mt-0.5">
                        {selectedRole.description}
                      </p>
                    </div>

                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="px-4 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white text-xs font-semibold rounded-lg flex items-center gap-2 shadow-xs transition-all shrink-0 cursor-pointer"
                    >
                      {saving ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      <span>Save Role Access</span>
                    </button>
                  </div>

                  {selectedRole.slug === "super_admin" && (
                    <div className="mb-4 p-3 rounded-lg bg-[#387A54]/10 border border-[#387A54]/20 text-xs text-[#387A54] flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                      <span>
                        The Super Admin role is hard-wired with root administrative privileges across every subsystem.
                      </span>
                    </div>
                  )}

                  {/* Modules grid */}
                  <div className="space-y-6 max-h-[500px] overflow-y-auto pr-2">
                    {Object.entries(groupedPerms).map(([mod, perms]) => {
                      const allSelected = perms.every((p) => selectedPermIds.includes(p.id));

                      return (
                        <div key={mod} className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E7DED5]">
                          <div className="flex items-center justify-between pb-2 mb-3 border-b border-[#E7DED5]">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4A3325]">
                              {mod} Module ({perms.length})
                            </h3>
                            <button
                              type="button"
                              onClick={() => handleSelectAllInModule(perms)}
                              className="text-[11px] font-semibold text-[#6F4E37] hover:underline"
                            >
                              {allSelected ? "Deselect All" : "Select All"}
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            {perms.map((p) => {
                              const checked = selectedPermIds.includes(p.id);
                              return (
                                <label
                                  key={p.id}
                                  className={`flex items-start gap-2.5 p-2 rounded-lg border transition-all cursor-pointer ${
                                    checked
                                      ? "bg-white border-[#6F4E37]/40 shadow-2xs"
                                      : "bg-white/50 border-transparent hover:bg-white"
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => togglePermission(p.id)}
                                    className="mt-0.5 rounded border-[#E7DED5] text-[#6F4E37] focus:ring-[#6F4E37]"
                                  />
                                  <div>
                                    <p className="font-semibold text-[#29231F] text-[11px] leading-tight">
                                      {p.name}
                                    </p>
                                    <p className="text-[10px] text-[#766B63] mt-0.5">
                                      {p.description || p.slug}
                                    </p>
                                  </div>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="text-center py-20 text-xs text-[#766B63]">
                  Select a role from the left list to review and modify its operational permissions.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
