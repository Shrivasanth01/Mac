"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api, ClassItem, TeacherItem } from "@/lib/api";
import {
  Calendar,
  Plus,
  Users,
  DoorOpen,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  Layers,
  GraduationCap
} from "lucide-react";

export default function AcademicsPage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [showAddClassModal, setShowAddClassModal] = useState(false);
  const [showAddSectionModal, setShowAddSectionModal] = useState(false);
  const [targetClassForSection, setTargetClassForSection] = useState<ClassItem | null>(null);

  // Form states
  const [newClass, setNewClass] = useState({
    name: "",
    code: "",
    stage: "Secondary",
    order_index: 10,
    description: "",
  });

  const [newSection, setNewSection] = useState({
    name: "C",
    room_number: "Room 103",
    capacity: 40,
    class_teacher_id: undefined as number | undefined,
  });

  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [clsData, tchData] = await Promise.all([
        api.getClasses(),
        api.getTeachers(),
      ]);
      setClasses(clsData);
      setTeachers(tchData);
    } catch (err: any) {
      console.error("Failed to load academic classes:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const created = await api.createClass(newClass);
      setSuccessMsg(`Academic level "${created.name}" created successfully.`);
      setShowAddClassModal(false);
      setNewClass({ name: "", code: "", stage: "Secondary", order_index: 10, description: "" });
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create class");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetClassForSection) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.createSection({
        class_id: targetClassForSection.id,
        name: newSection.name,
        room_number: newSection.room_number,
        capacity: Number(newSection.capacity),
        class_teacher_id: newSection.class_teacher_id ? Number(newSection.class_teacher_id) : undefined,
      });
      setSuccessMsg(`Section "${newSection.name}" added to ${targetClassForSection.name}.`);
      setShowAddSectionModal(false);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to add section");
    } finally {
      setSubmitting(false);
    }
  };

  // Group classes by stage
  const stages = ["Primary", "Middle", "Secondary", "Senior Secondary"];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#29231F] tracking-tight">
              Class & Section Academic Hierarchy
            </h1>
            <p className="text-xs text-[#766B63] mt-0.5">
              Manage academic grade levels, classroom sections, classroom capacities, and assigned Class Mentors.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAddClassModal(true)}
              className="px-3.5 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white text-xs font-semibold rounded-lg flex items-center gap-2 shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Grade Level</span>
            </button>
          </div>
        </div>

        {successMsg && (
          <div className="p-3.5 rounded-xl bg-[#387A54]/10 border border-[#387A54]/20 flex items-center gap-2.5 text-xs text-[#387A54]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Classes by Stage */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#6F4E37] mb-2" />
            <p className="text-xs text-[#766B63]">Loading academic grade levels...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {stages.map((stage) => {
              const stageClasses = classes.filter((c) => c.stage === stage);
              if (stageClasses.length === 0) return null;

              return (
                <div key={stage} className="space-y-3">
                  <div className="flex items-center gap-2 border-b border-[#E7DED5] pb-2">
                    <Layers className="w-4 h-4 text-[#6F4E37]" />
                    <h2 className="text-sm font-bold uppercase tracking-wider text-[#4A3325]">
                      {stage} Stage ({stageClasses.length} Grade Levels)
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {stageClasses.map((c) => (
                      <div key={c.id} className="card-premium p-4 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between pb-2 border-b border-[#E7DED5] mb-3">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-lg bg-[#6F4E37] text-white flex items-center justify-center font-bold text-xs">
                                {c.name.replace("Class ", "")}
                              </div>
                              <div>
                                <h3 className="font-bold text-xs text-[#29231F]">{c.name}</h3>
                                <p className="text-[10px] text-[#766B63] font-mono">{c.code}</p>
                              </div>
                            </div>
                            <span className="text-[11px] font-bold text-[#6F4E37] bg-[#E8DCCF]/40 px-2 py-0.5 rounded">
                              {c.total_students} Students
                            </span>
                          </div>

                          {/* Sections */}
                          <div className="space-y-2 mb-3">
                            {c.sections.map((s) => (
                              <div
                                key={s.id}
                                className="p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] text-xs flex items-center justify-between"
                              >
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold text-[#29231F]">Section {s.name}</span>
                                    {s.room_number && (
                                      <span className="text-[10px] text-[#766B63] flex items-center gap-1">
                                        <DoorOpen className="w-3 h-3 text-[#6F4E37]" />
                                        {s.room_number}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[10px] text-[#766B63] mt-0.5 flex items-center gap-1">
                                    <UserCheck className="w-3 h-3 text-[#6F4E37]" />
                                    <span>Mentor: <strong>{s.class_teacher_name || "Unassigned"}</strong></span>
                                  </p>
                                </div>

                                <div className="text-right">
                                  <span className="text-[11px] font-semibold text-[#29231F]">
                                    {s.student_count}/{s.capacity}
                                  </span>
                                  <p className="text-[9px] text-[#766B63]">enrolled</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="pt-2 border-t border-[#E7DED5] flex justify-end">
                          <button
                            onClick={() => {
                              setTargetClassForSection(c);
                              setShowAddSectionModal(true);
                            }}
                            className="px-2.5 py-1 text-[11px] font-semibold text-[#6F4E37] hover:bg-[#E8DCCF]/30 rounded transition-colors flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add Section</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Add Class Modal */}
        {showAddClassModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-md w-full p-6 shadow-xl animate-in fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5] mb-4">
                <h3 className="text-sm font-bold text-[#29231F]">Create Academic Grade Level</h3>
                <button
                  onClick={() => setShowAddClassModal(false)}
                  className="p-1 rounded-md hover:bg-[#FAF8F5] text-[#766B63]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateClass} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Class Name (e.g. Class 11)</label>
                  <input
                    type="text"
                    value={newClass.name}
                    onChange={(e) => setNewClass({ ...newClass, name: e.target.value })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Class Code (e.g. CLS-11)</label>
                  <input
                    type="text"
                    value={newClass.code}
                    onChange={(e) => setNewClass({ ...newClass, code: e.target.value })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Academic Stage</label>
                  <select
                    value={newClass.stage}
                    onChange={(e) => setNewClass({ ...newClass, stage: e.target.value })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  >
                    <option value="Primary">Primary (1 - 5)</option>
                    <option value="Middle">Middle (6 - 8)</option>
                    <option value="Secondary">Secondary (9 - 10)</option>
                    <option value="Senior Secondary">Senior Secondary (11 - 12)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Sort / Order Index</label>
                  <input
                    type="number"
                    value={newClass.order_index}
                    onChange={(e) => setNewClass({ ...newClass, order_index: Number(e.target.value) })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowAddClassModal(false)}
                    className="px-3.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-1.5 bg-[#6F4E37] text-white font-semibold rounded-lg"
                  >
                    Create Grade Level
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Add Section Modal */}
        {showAddSectionModal && targetClassForSection && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-md w-full p-6 shadow-xl animate-in fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5] mb-4">
                <h3 className="text-sm font-bold text-[#29231F]">
                  Add Section to {targetClassForSection.name}
                </h3>
                <button
                  onClick={() => setShowAddSectionModal(false)}
                  className="p-1 rounded-md hover:bg-[#FAF8F5] text-[#766B63]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateSection} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Section Identifier (e.g. C, D)</label>
                  <input
                    type="text"
                    value={newSection.name}
                    onChange={(e) => setNewSection({ ...newSection, name: e.target.value })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Classroom / Room Number</label>
                  <input
                    type="text"
                    value={newSection.room_number}
                    onChange={(e) => setNewSection({ ...newSection, room_number: e.target.value })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Student Capacity</label>
                  <input
                    type="number"
                    min="1"
                    value={newSection.capacity}
                    onChange={(e) => setNewSection({ ...newSection, capacity: Number(e.target.value) })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Class Teacher Mentor</label>
                  <select
                    value={newSection.class_teacher_id || ""}
                    onChange={(e) =>
                      setNewSection({ ...newSection, class_teacher_id: e.target.value ? Number(e.target.value) : undefined })
                    }
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  >
                    <option value="">No Class Teacher Assigned</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.full_name} ({t.designation})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowAddSectionModal(false)}
                    className="px-3.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-1.5 bg-[#6F4E37] text-white font-semibold rounded-lg"
                  >
                    Save Section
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
