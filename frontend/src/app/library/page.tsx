"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  libraryApi,
  BookData,
  BookIssueData,
  BookReservationData,
  LibrarySettingData,
  LibraryDashboardData,
  api,
  StudentItem,
} from "@/lib/api";
import {
  BookOpen,
  Bookmark,
  Search,
  Filter,
  Plus,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Clock,
  RotateCcw,
  Check,
  X,
  Loader2,
  Users,
  Settings,
  DollarSign,
  AlertTriangle,
  QrCode,
  Tag
} from "lucide-react";

export default function LibraryPage() {
  const [activeTab, setActiveTab] = useState<"catalogue" | "issues" | "circulation" | "settings">("catalogue");
  const [dashboard, setDashboard] = useState<LibraryDashboardData | null>(null);
  const [books, setBooks] = useState<BookData[]>([]);
  const [issues, setIssues] = useState<BookIssueData[]>([]);
  const [settings, setSettings] = useState<LibrarySettingData | null>(null);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  // Modals
  const [showAddBookModal, setShowAddBookModal] = useState(false);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [selectedIssueForReturn, setSelectedIssueForReturn] = useState<BookIssueData | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Book Form
  const [bookForm, setBookForm] = useState({
    title: "",
    isbn: "",
    author: "",
    publisher: "",
    category: "Mathematics",
    total_copies: 3,
    shelf_location: "Shelf A-1",
    language: "English"
  });

  // Issue Form
  const [issueForm, setIssueForm] = useState({
    book_id: 0,
    student_id: 0,
    days: 14
  });

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [dashRes, bRes, issRes, settRes] = await Promise.all([
        libraryApi.getDashboard().catch(() => null),
        libraryApi.getBooks().catch(() => []),
        libraryApi.getIssues().catch(() => []),
        libraryApi.getSettings().catch(() => null),
      ]);

      setDashboard(dashRes);
      setBooks(bRes || []);
      setIssues(issRes || []);
      setSettings(settRes);

      // Load students for issue modal
      api.getStudents()
        .then((res: any) => {
          if (res && res.items) setStudents(res.items);
          else if (Array.isArray(res)) setStudents(res);
        })
        .catch(() => {});
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to load library records");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    try {
      await libraryApi.createBook({
        title: bookForm.title,
        isbn: bookForm.isbn,
        author: bookForm.author,
        publisher: bookForm.publisher,
        category: bookForm.category,
        total_copies: Number(bookForm.total_copies),
        available_copies: Number(bookForm.total_copies),
        shelf_location: bookForm.shelf_location,
        language: bookForm.language
      });
      setSuccessMsg("Book title added to catalogue successfully!");
      setShowAddBookModal(false);
      loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to add book to catalogue");
    } finally {
      setModalLoading(false);
    }
  };

  const handleIssueBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    try {
      const today = new Date();
      const dueDate = new Date();
      dueDate.setDate(today.getDate() + Number(issueForm.days));

      await libraryApi.issueBook({
        book_id: Number(issueForm.book_id),
        student_id: Number(issueForm.student_id),
        issue_date: today.toISOString().split("T")[0],
        due_date: dueDate.toISOString().split("T")[0]
      });
      setSuccessMsg("Book successfully issued to student!");
      setShowIssueModal(false);
      loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || "Issue failed. Verify copy availability or student borrowing limit.");
    } finally {
      setModalLoading(false);
    }
  };

  const handleReturnBook = async (issueId: number) => {
    setModalLoading(true);
    try {
      await libraryApi.returnBook(issueId, {
        return_date: new Date().toISOString().split("T")[0],
        fine_amount: 0.0,
        fine_paid: true,
        condition_on_return: "Good"
      });
      setSuccessMsg("Book returned to catalogue successfully!");
      setShowReturnModal(false);
      loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to process book return");
    } finally {
      setModalLoading(false);
    }
  };

  const handleWaiveFine = async (issueId: number) => {
    try {
      await libraryApi.waiveFine(issueId, "Principal approved waiver");
      setSuccessMsg("Fine waived successfully!");
      loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to waive fine");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#EFEBE7] pb-4">
          <div>
            <h1 className="text-2xl font-bold text-[#4E342E] flex items-center gap-2">
              <BookOpen className="w-7 h-7 text-[#795548]" />
              Library & Circulation Management
            </h1>
            <p className="text-sm text-[#A1887F]">
              Book catalogue, copy barcodes, physical loans, borrowing limits & overdue fine waivers
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={loadAllData}
              className="p-2 border border-[#D7CCC8] rounded-lg hover:bg-[#FAF8F6] text-[#795548] transition-colors"
              title="Refresh"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
            <button
              onClick={() => setShowAddBookModal(true)}
              className="px-4 py-2 bg-[#795548] text-white rounded-lg hover:bg-[#4E342E] transition-colors flex items-center gap-2 text-sm font-medium shadow-sm"
            >
              <Plus className="w-4 h-4" /> Add Book Title
            </button>
            <button
              onClick={() => setShowIssueModal(true)}
              className="px-4 py-2 border border-[#795548] text-[#795548] rounded-lg hover:bg-[#EFEBE7] transition-colors flex items-center gap-2 text-sm font-medium"
            >
              <Plus className="w-4 h-4" /> Issue Book
            </button>
          </div>
        </div>

        {/* Notifications */}
        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-sm flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
            <button onClick={() => setSuccessMsg(null)}><X className="w-4 h-4" /></button>
          </div>
        )}
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-sm flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
            <button onClick={() => setErrorMsg(null)}><X className="w-4 h-4" /></button>
          </div>
        )}

        {/* Dashboard Top Cards */}
        {dashboard && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-[#EFEBE7] shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A1887F]">Titles in Library</span>
                <BookOpen className="w-5 h-5 text-[#795548]" />
              </div>
              <div className="mt-2 text-2xl font-bold text-[#4E342E]">{dashboard.total_books}</div>
              <div className="text-xs text-[#795548] mt-1">{dashboard.total_copies} total physical copies</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-[#EFEBE7] shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A1887F]">Available Copies</span>
                <CheckCircle2 className="w-5 h-5 text-emerald-700" />
              </div>
              <div className="mt-2 text-2xl font-bold text-emerald-700">{dashboard.available_copies}</div>
              <div className="text-xs text-[#A1887F] mt-1">Ready for circulation</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-[#EFEBE7] shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A1887F]">Currently Issued</span>
                <Users className="w-5 h-5 text-[#795548]" />
              </div>
              <div className="mt-2 text-2xl font-bold text-[#4E342E]">{dashboard.issued_copies}</div>
              <div className="text-xs text-amber-700 font-medium mt-1">{dashboard.overdue_books} overdue loans</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-[#EFEBE7] shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A1887F]">Fines Collected</span>
                <DollarSign className="w-5 h-5 text-[#795548]" />
              </div>
              <div className="mt-2 text-2xl font-bold text-[#4E342E]">₹{dashboard.total_fines_collected}</div>
              <div className="text-xs text-rose-600 font-medium mt-1">₹{dashboard.pending_fines} pending fines</div>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex border-b border-[#EFEBE7] gap-2 overflow-x-auto">
          {[
            { key: "catalogue", label: "Catalogue & Copies", icon: BookOpen },
            { key: "issues", label: "Active Loans & Returns", icon: RotateCcw },
            { key: "settings", label: "Borrowing Rules & Settings", icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  isActive
                    ? "border-[#795548] text-[#4E342E] bg-[#FAF8F6]"
                    : "border-transparent text-[#A1887F] hover:text-[#4E342E] hover:border-[#D7CCC8]"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: BOOK CATALOGUE */}
        {activeTab === "catalogue" && (
          <div className="space-y-4">
            {/* Filters */}
            <div className="bg-white p-4 rounded-xl border border-[#EFEBE7] flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#A1887F] absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search by title, author, or ISBN..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-sm border border-[#D7CCC8] rounded-lg focus:ring-1 focus:ring-[#795548]"
                />
              </div>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-1.5 text-sm border border-[#D7CCC8] rounded-lg text-[#4E342E]"
              >
                <option value="all">All Categories</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Science">Science</option>
                <option value="Computer Science">Computer Science</option>
                <option value="Biography">Biography</option>
                <option value="Literature">Literature</option>
              </select>
            </div>

            {/* Books Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {books
                .filter((b) => selectedCategory === "all" || b.category.toLowerCase() === selectedCategory.toLowerCase())
                .filter((b) => !searchQuery || b.title.toLowerCase().includes(searchQuery.toLowerCase()) || b.author.toLowerCase().includes(searchQuery.toLowerCase()))
                .map((b) => (
                  <div key={b.id} className="bg-white rounded-xl border border-[#EFEBE7] p-5 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#EFEBE7] text-[#4E342E]">
                          {b.category}
                        </span>
                        <h3 className="font-bold text-base text-[#4E342E] mt-2 line-clamp-1">{b.title}</h3>
                        <p className="text-xs text-[#795548]">by {b.author}</p>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                        b.available_copies > 0 ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                      }`}>
                        {b.available_copies > 0 ? `${b.available_copies} Available` : "Checked Out"}
                      </span>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#FAF8F6] text-xs space-y-1.5 text-[#795548]">
                      <div className="flex justify-between">
                        <span>ISBN:</span>
                        <span className="font-mono text-[#4E342E]">{b.isbn || "N/A"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Shelf Location:</span>
                        <span className="font-medium text-[#4E342E]">{b.shelf_location || "General Shelf"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Total Copies:</span>
                        <span className="font-medium text-[#4E342E]">{b.total_copies} physical items</span>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#FAF8F6] flex items-center justify-between">
                      <button
                        onClick={() => {
                          setIssueForm({ ...issueForm, book_id: b.id });
                          setShowIssueModal(true);
                        }}
                        disabled={b.available_copies === 0}
                        className="text-xs bg-[#795548] text-white px-3 py-1.5 rounded hover:bg-[#4E342E] transition-colors disabled:opacity-50"
                      >
                        Issue Copy
                      </button>
                      <span className="text-[11px] text-[#A1887F]">Publisher: {b.publisher || "N/A"}</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* TAB 2: ACTIVE LOANS & RETURNS */}
        {activeTab === "issues" && (
          <div className="bg-white rounded-xl border border-[#EFEBE7] shadow-sm overflow-hidden">
            <div className="p-4 border-b border-[#EFEBE7] flex justify-between items-center">
              <h3 className="font-bold text-sm text-[#4E342E]">Active Book Loans & Due Tracking</h3>
              <button
                onClick={() => setShowIssueModal(true)}
                className="px-3 py-1.5 bg-[#795548] text-white rounded text-xs font-medium hover:bg-[#4E342E]"
              >
                + New Issue
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8F6] text-[#795548] border-b border-[#EFEBE7]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Book Title</th>
                    <th className="py-3 px-4 font-semibold">Borrower</th>
                    <th className="py-3 px-4 font-semibold">Accession Barcode</th>
                    <th className="py-3 px-4 font-semibold">Issue Date</th>
                    <th className="py-3 px-4 font-semibold">Due Date</th>
                    <th className="py-3 px-4 font-semibold">Status / Fine</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEBE7]">
                  {issues.map((iss) => (
                    <tr key={iss.id} className="hover:bg-[#FAF8F6] transition-colors">
                      <td className="py-3 px-4 font-medium text-[#4E342E]">{iss.book_title || "Unknown Book"}</td>
                      <td className="py-3 px-4 text-[#795548]">{iss.student_name || "Staff Member"}</td>
                      <td className="py-3 px-4 font-mono text-[#795548]">{iss.accession_number || "ACC-001"}</td>
                      <td className="py-3 px-4 text-[#795548]">{iss.issue_date}</td>
                      <td className="py-3 px-4 font-medium text-[#4E342E]">{iss.due_date}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          iss.status === "Issued"
                            ? "bg-blue-100 text-blue-800"
                            : iss.status === "Overdue"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}>
                          {iss.status}
                        </span>
                        {iss.fine_amount > 0 && (
                          <span className="ml-2 font-bold text-rose-600">₹{iss.fine_amount}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        {iss.status !== "Returned" && (
                          <button
                            onClick={() => handleReturnBook(iss.id)}
                            className="px-2.5 py-1 bg-[#FAF8F6] border border-[#D7CCC8] hover:bg-[#EFEBE7] text-[#795548] rounded font-medium text-[11px]"
                          >
                            Return Book
                          </button>
                        )}
                        {iss.fine_amount > 0 && !iss.fine_paid && (
                          <button
                            onClick={() => handleWaiveFine(iss.id)}
                            className="px-2 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded text-[11px] hover:bg-amber-100"
                          >
                            Waive Fine
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {issues.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[#A1887F]">
                        No active book loans on record.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: SETTINGS & RULES */}
        {activeTab === "settings" && settings && (
          <div className="bg-white rounded-xl border border-[#EFEBE7] p-6 shadow-sm max-w-2xl space-y-4 text-xs">
            <h3 className="font-bold text-base text-[#4E342E]">Institutional Library Policy & Limits</h3>
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="p-4 bg-[#FAF8F6] rounded-lg border border-[#EFEBE7]">
                <span className="text-[#A1887F]">Student Max Books</span>
                <div className="text-xl font-bold text-[#4E342E] mt-1">{settings.max_books_student} books</div>
              </div>
              <div className="p-4 bg-[#FAF8F6] rounded-lg border border-[#EFEBE7]">
                <span className="text-[#A1887F]">Staff Max Books</span>
                <div className="text-xl font-bold text-[#4E342E] mt-1">{settings.max_books_staff} books</div>
              </div>
              <div className="p-4 bg-[#FAF8F6] rounded-lg border border-[#EFEBE7]">
                <span className="text-[#A1887F]">Student Issue Duration</span>
                <div className="text-xl font-bold text-[#4E342E] mt-1">{settings.issue_duration_days_student} days</div>
              </div>
              <div className="p-4 bg-[#FAF8F6] rounded-lg border border-[#EFEBE7]">
                <span className="text-[#A1887F]">Overdue Fine Rate</span>
                <div className="text-xl font-bold text-[#4E342E] mt-1">₹{settings.fine_per_day} / day</div>
              </div>
            </div>
          </div>
        )}

        {/* MODAL: ADD BOOK */}
        {showAddBookModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-[#D7CCC8]">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="font-bold text-lg text-[#4E342E]">Add Book to Catalogue</h3>
                <button onClick={() => setShowAddBookModal(false)}><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleCreateBook} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#4E342E] mb-1">Book Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Higher Engineering Mathematics"
                    value={bookForm.title}
                    onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
                    className="w-full p-2 border border-[#D7CCC8] rounded"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Author *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. B.S. Grewal"
                      value={bookForm.author}
                      onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">ISBN</label>
                    <input
                      type="text"
                      placeholder="978-..."
                      value={bookForm.isbn}
                      onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Category</label>
                    <select
                      value={bookForm.category}
                      onChange={(e) => setBookForm({ ...bookForm, category: e.target.value })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    >
                      <option value="Mathematics">Mathematics</option>
                      <option value="Science">Science</option>
                      <option value="Computer Science">Computer Science</option>
                      <option value="Literature">Literature</option>
                      <option value="Biography">Biography</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Total Copies</label>
                    <input
                      type="number"
                      min={1}
                      value={bookForm.total_copies}
                      onChange={(e) => setBookForm({ ...bookForm, total_copies: Number(e.target.value) })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t">
                  <button
                    type="button"
                    onClick={() => setShowAddBookModal(false)}
                    className="px-4 py-2 border rounded text-[#795548]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={modalLoading}
                    className="px-4 py-2 bg-[#795548] text-white rounded font-medium hover:bg-[#4E342E]"
                  >
                    {modalLoading ? "Adding..." : "Add to Catalogue"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: ISSUE BOOK */}
        {showIssueModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-[#D7CCC8]">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="font-bold text-lg text-[#4E342E]">Issue Book to Student</h3>
                <button onClick={() => setShowIssueModal(false)}><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleIssueBook} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#4E342E] mb-1">Select Book *</label>
                  <select
                    required
                    value={issueForm.book_id}
                    onChange={(e) => setIssueForm({ ...issueForm, book_id: Number(e.target.value) })}
                    className="w-full p-2 border border-[#D7CCC8] rounded"
                  >
                    <option value={0}>-- Select Book --</option>
                    {books.map((b) => (
                      <option key={b.id} value={b.id} disabled={b.available_copies === 0}>
                        {b.title} ({b.available_copies} available)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#4E342E] mb-1">Select Student *</label>
                  <select
                    required
                    value={issueForm.student_id}
                    onChange={(e) => setIssueForm({ ...issueForm, student_id: Number(e.target.value) })}
                    className="w-full p-2 border border-[#D7CCC8] rounded"
                  >
                    <option value={0}>-- Select Student --</option>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.admission_number})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#4E342E] mb-1">Loan Duration (Days)</label>
                  <input
                    type="number"
                    value={issueForm.days}
                    onChange={(e) => setIssueForm({ ...issueForm, days: Number(e.target.value) })}
                    className="w-full p-2 border border-[#D7CCC8] rounded"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t">
                  <button
                    type="button"
                    onClick={() => setShowIssueModal(false)}
                    className="px-4 py-2 border rounded text-[#795548]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={modalLoading}
                    className="px-4 py-2 bg-[#795548] text-white rounded font-medium hover:bg-[#4E342E]"
                  >
                    {modalLoading ? "Issuing..." : "Confirm Issue"}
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
