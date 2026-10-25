"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api, UserSummary, RoleData } from "@/lib/api";
import {
  Users,
  Search,
  Plus,
  Shield,
  Mail,
  Phone,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X
} from "lucide-react";

export default function UsersDirectoryPage() {
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [roles, setRoles] = useState<RoleData[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [newUser, setNewUser] = useState({
    username: "",
    email: "",
    first_name: "",
    last_name: "",
    phone: "",
    password: "",
    role_ids: [] as number[],
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [usersData, rolesData] = await Promise.all([
        api.getUsers({ search, role_slug: roleFilter || undefined }),
        api.getRoles(),
      ]);
      setUsers(usersData);
      setRoles(rolesData);
    } catch (err: any) {
      console.error("Failed to load users:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, roleFilter]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/v1/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("school_erp_token")}`,
        },
        body: JSON.stringify(newUser),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || "Failed to create user");
      }

      setSuccessMsg(`User "${newUser.username}" created successfully.`);
      setShowAddModal(false);
      setNewUser({
        username: "",
        email: "",
        first_name: "",
        last_name: "",
        phone: "",
        password: "",
        role_ids: [],
      });
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create user");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#29231F] tracking-tight">
              Institutional User Directory
            </h1>
            <p className="text-xs text-[#766B63] mt-0.5">
              Manage school administrators, educators, accountants, and non-instructional personnel.
            </p>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="px-3.5 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white text-xs font-semibold rounded-lg flex items-center gap-2 shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add School User</span>
          </button>
        </div>

        {successMsg && (
          <div className="p-3 rounded-xl bg-[#387A54]/10 border border-[#387A54]/20 flex items-center gap-2.5 text-xs text-[#387A54]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Filter Bar */}
        <div className="card-premium p-3 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-[#766B63] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by name, email, or username..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="p-1.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-xs text-[#29231F]"
          >
            <option value="">All Roles</option>
            {roles.map((r) => (
              <option key={r.id} value={r.slug}>
                {r.name}
              </option>
            ))}
          </select>

          <span className="text-xs text-[#766B63]">
            Total Users: <strong>{users.length}</strong>
          </span>
        </div>

        {/* User Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading ? (
            <div className="col-span-full py-20 flex flex-col items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-[#6F4E37] mb-2" />
              <p className="text-xs text-[#766B63]">Loading user directory...</p>
            </div>
          ) : users.length === 0 ? (
            <div className="col-span-full py-16 text-center text-xs text-[#766B63]">
              No users found matching your search.
            </div>
          ) : (
            users.map((u) => (
              <div key={u.id} className="card-premium p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#E8DCCF] text-[#4A3325] flex items-center justify-center font-bold text-xs border border-[#D7CCC0]">
                        {u.first_name[0] + u.last_name[0]}
                      </div>
                      <div>
                        <h3 className="font-semibold text-xs text-[#29231F]">
                          {u.first_name} {u.last_name}
                        </h3>
                        <p className="text-[11px] text-[#766B63]">@{u.username}</p>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                        u.is_active
                          ? "bg-[#387A54]/10 text-[#387A54]"
                          : "bg-[#B54747]/10 text-[#B54747]"
                      }`}
                    >
                      {u.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <div className="space-y-1 text-[11px] text-[#766B63] my-3">
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-[#6F4E37]" />
                      <span className="truncate">{u.email}</span>
                    </div>
                    {u.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-[#6F4E37]" />
                        <span>{u.phone}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E7DED5] flex flex-wrap gap-1">
                  {u.roles.map((r) => (
                    <span
                      key={r.id}
                      className="text-[10px] px-2 py-0.5 rounded bg-[#FAF8F5] text-[#4A3325] font-semibold border border-[#E7DED5]"
                    >
                      {r.name}
                    </span>
                  ))}
                  {u.is_superuser && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-[#6F4E37] text-white font-semibold">
                      Super Admin
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Add User Modal */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-lg w-full p-6 shadow-xl animate-in fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5] mb-4">
                <h3 className="text-sm font-bold text-[#29231F]">Register New School User</h3>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="p-1 rounded-md hover:bg-[#FAF8F5] text-[#766B63]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {errorMsg && (
                <div className="mb-4 p-2.5 rounded-lg bg-[#B54747]/10 text-xs text-[#B54747]">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleCreateUser} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#4A3325] mb-1">First Name</label>
                    <input
                      type="text"
                      value={newUser.first_name}
                      onChange={(e) => setNewUser({ ...newUser, first_name: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#4A3325] mb-1">Last Name</label>
                    <input
                      type="text"
                      value={newUser.last_name}
                      onChange={(e) => setNewUser({ ...newUser, last_name: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#4A3325] mb-1">Username</label>
                    <input
                      type="text"
                      value={newUser.username}
                      onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#4A3325] mb-1">Email</label>
                    <input
                      type="email"
                      value={newUser.email}
                      onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#4A3325] mb-1">Initial Password</label>
                    <input
                      type="password"
                      value={newUser.password}
                      onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#4A3325] mb-1">Telephone</label>
                    <input
                      type="text"
                      value={newUser.phone}
                      onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#4A3325] mb-1.5">
                    Assign Roles (Select 1 or more)
                  </label>
                  <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg">
                    {roles.map((r) => (
                      <label key={r.id} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newUser.role_ids.includes(r.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setNewUser({ ...newUser, role_ids: [...newUser.role_ids, r.id] });
                            } else {
                              setNewUser({
                                ...newUser,
                                role_ids: newUser.role_ids.filter((id) => id !== r.id),
                              });
                            }
                          }}
                          className="rounded text-[#6F4E37] focus:ring-[#6F4E37]"
                        />
                        <span className="truncate">{r.name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-3.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-1.5 bg-[#6F4E37] text-white font-semibold rounded-lg flex items-center gap-1.5"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Register User</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
